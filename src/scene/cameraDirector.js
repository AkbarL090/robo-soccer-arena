import { MathUtils, Vector3 } from 'three'
import { BROADCAST_CAMERA, CAMERA, CAMERA_FEEL, EYE_CAMERA, FOLLOW_CAMERA, MENU_CAMERA, REPLAY_CAMERA } from '../config/camera'
import { FIELD } from '../config/field'
import { angleDelta, angleTo, clamp, distance, lerp } from '../match/math'
import { fitFov } from './cameraFraming'
import { keepCameraInside } from './cameraHull'

/** Sudut tunduk kamera saat pemain tidak mengaturnya. */
export function defaultPitch(mode, hasWeapons) {
  if (mode === 'mata') return EYE_CAMERA.pitch
  return hasWeapons ? FOLLOW_CAMERA.shoulder.pitch : FOLLOW_CAMERA.pitch
}

const spot = new Vector3()
const damp = (rate, dt) => 1 - Math.exp(-rate * dt)

/** Mengatur posisi kamera untuk menu, mode ikuti robot, dan mode siaran. */
export class CameraDirector {
  mode = 'menu'
  target = new Vector3()
  anchor = new Vector3()
  stride = 0
  position = new Vector3()
  menuPosition = new Vector3()
  snap = true
  time = 0
  sprintBlend = 0
  // Geseran gambar ke samping, -1 sampai 1 selebar layar.
  shift = 0
  calm = window.matchMedia('(prefers-reduced-motion: reduce)')

  setMode(mode) {
    this.mode = mode
    this.snap = true
  }

  update(camera, aspect, game, delta) {
    const { sim, view } = game
    if (!sim) return
    const dt = Math.min(delta, 0.1)
    this.time += dt
    if (this.mode !== 'menu') this.shift = 0
    if (this.mode === 'ulang' && game.replay) this.showReplay(game.replay.stage, dt)
    else if (this.mode === 'ikuti' && sim.controlled) this.follow(game, dt)
    else if (this.mode === 'mata' && sim.controlled) this.lookFromEyes(game, dt)
    else if (this.mode === 'menu') this.showLineup(camera, aspect, this.menuShot(game.store.get()), game.panelLeft, dt)
    else this.broadcast(sim, view, dt)

    camera.position.copy(this.position)
    camera.lookAt(this.target)
    this.applyShake(camera, game.effects.shake)
    this.updateSprint(sim, game.viewDelta)
    const fov = this.fovFor(aspect)
    const offset = this.shift * camera.getFilmWidth() * Math.tan(MathUtils.degToRad(fov / 2)) * aspect
    if (Math.abs(camera.fov - fov) > 0.01 || Math.abs(camera.filmOffset + offset) > 0.01) {
      camera.fov = fov
      camera.filmOffset = -offset
      camera.updateProjectionMatrix()
    }
    this.snap = false
  }

  get yaw() {
    return angleTo(this.position, this.target)
  }

  fovFor(aspect) {
    if (this.mode === 'menu') return this.menuFov
    const base =
      this.mode === 'ulang' ? REPLAY_CAMERA.fov
      : this.mode === 'ikuti' ? FOLLOW_CAMERA.fov + this.sprintBlend * CAMERA_FEEL.sprintFov
      : this.mode === 'mata' ? EYE_CAMERA.fov + this.sprintBlend * CAMERA_FEEL.sprintFov
      : BROADCAST_CAMERA.fov
    // Layar sempit mendapat sudut lebih lebar, supaya sisi lapangan tidak terpotong.
    return clamp(base * Math.max(1, Math.sqrt(1.5 / aspect)), base, CAMERA.maxFov)
  }

  applyShake(camera, shake) {
    if (this.calm.matches || shake < 0.005) return
    const reach = shake * CAMERA_FEEL.shakeDistance
    camera.position.x += Math.sin(this.time * 71) * reach
    camera.position.y += Math.sin(this.time * 89 + 1) * reach
    camera.rotateZ(Math.sin(this.time * 63 + 2) * shake * 0.018)
  }

  updateSprint(sim, dt) {
    const target = sim.controlled?.sprinting && !this.calm.matches ? 1 : 0
    this.sprintBlend = lerp(this.sprintBlend, target, damp(CAMERA_FEEL.fovRate, dt))
  }

  showReplay({ ball, goalSide }, dt) {
    const { height, fromGoalLine, z, followRate } = REPLAY_CAMERA
    // Berdiri di seberang arah datangnya bola, supaya tidak terhalang penendang.
    if (this.snap) this.replaySide = ball.z > 0 ? -1 : 1
    const blend = this.snap ? 1 : damp(followRate, dt)
    this.target.lerp(ball, blend)
    this.position.set(goalSide * (FIELD.halfLength - fromGoalLine), height, this.replaySide * z)
  }

  menuShot({ screen, previewKind, gachaView }) {
    if (gachaView) return `gacha-${gachaView}`
    if (screen !== 'koleksi') return screen
    return { bola: 'koleksi-bola', senjata: 'senjata' }[previewKind] ?? screen
  }

  /** beside: gambar digeser tanpa mengubah perspektif, supaya subjek tidak tertutup panel. */
  showLineup(camera, aspect, screen, panelLeft, dt) {
    const { shots, minFov, maxFov, lineHeight, swayAngle, swaySpeed, moveRate } = MENU_CAMERA
    const shot = shots[screen] ?? shots.beranda
    const { position, target, halfWidth, beside } = shot
    const frame = halfWidth && [-halfWidth, halfWidth].flatMap((x) => [[x, 0, 0], [x, lineHeight, 0]])
    const fov = shot.fov ?? fitFov({ position, target, frame, aspect, min: minFov, max: maxFov })
    const sway = this.calm.matches ? 0 : Math.sin(this.time * swaySpeed) * swayAngle
    const blend = this.snap ? 1 : damp(moveRate, dt)
    this.menuFov = this.snap ? fov : lerp(this.menuFov, fov, blend)
    this.shift = lerp(this.shift, beside ? panelLeft - 1 : 0, blend)
    this.menuPosition.lerp(spot.set(...position), blend)
    this.target.lerp(spot.set(...target), blend)
    this.position.copy(this.menuPosition).applyAxisAngle(camera.up, sway)
  }

  broadcast(sim, view, dt) {
    const { height, z, maxX, followRate } = BROADCAST_CAMERA
    view.yaw = Math.PI
    const blend = this.snap ? 1 : damp(followRate, dt)
    const x = clamp(sim.ball.x, -maxX, maxX)
    this.target.x = lerp(this.target.x, x, blend)
    this.target.y = lerp(this.target.y, 0, blend)
    this.target.z = lerp(this.target.z, clamp(sim.ball.z, -4, 5) * 0.5, blend)
    this.position.set(this.target.x * 0.75, height, z)
  }

  follow(game, dt) {
    const { sim, view, alpha } = game
    const robot = sim.controlled
    const config = FOLLOW_CAMERA
    if (!view.locked) this.recenter(sim, view, dt)
    const shoulder = sim.hasWeapons ? config.shoulder : { side: 0, up: 0, maxBallPull: config.maxBallPull }

    const x = lerp(robot.previous.x, robot.x, alpha)
    const z = lerp(robot.previous.z, robot.z, alpha)
    const gap = distance(robot, sim.ball)
    const pull = gap ? Math.min(gap * config.ballPull, shoulder.maxBallPull) / gap : 0
    const blend = this.snap ? 1 : damp(config.followRate, dt)
    this.anchor.x = lerp(this.anchor.x, x + (sim.ball.x - x) * pull, blend)
    this.anchor.z = lerp(this.anchor.z, z + (sim.ball.z - z) * pull, blend)
    this.target.set(
      this.anchor.x - Math.cos(view.yaw) * shoulder.side,
      config.targetHeight + shoulder.up,
      this.anchor.z + Math.sin(view.yaw) * shoulder.side,
    )

    const flat = config.distance * Math.cos(view.pitch)
    this.position.set(
      this.target.x - Math.sin(view.yaw) * flat,
      this.target.y + config.distance * Math.sin(view.pitch),
      this.target.z - Math.cos(view.yaw) * flat,
    )
    keepCameraInside(this.position)
  }

  lookFromEyes({ sim, view, alpha }, dt) {
    const robot = sim.controlled
    if (!view.locked) this.recenter(sim, view, dt)
    const x = lerp(robot.previous.x, robot.x, alpha)
    const z = lerp(robot.previous.z, robot.z, alpha)
    // Ayunan kepala mengikuti kecepatan lari.
    const speed = Math.hypot(robot.vx, robot.vz)
    this.stride += speed * dt * 2.4
    const bob = this.calm.matches ? 0 : Math.sin(this.stride) * 0.018 * clamp(speed / 3, 0, 1)
    const flat = Math.cos(view.pitch)
    this.position.set(
      x + Math.sin(view.yaw) * EYE_CAMERA.forward,
      EYE_CAMERA.height + bob,
      z + Math.cos(view.yaw) * EYE_CAMERA.forward,
    )
    this.target.set(
      this.position.x + Math.sin(view.yaw) * flat,
      this.position.y - Math.sin(view.pitch),
      this.position.z + Math.cos(view.yaw) * flat,
    )
  }

  /** Setelah pemain berhenti memutar kamera, arah pandang perlahan kembali ke permainan. */
  recenter(sim, view, dt) {
    const { recenterDelay, recenterRate } = FOLLOW_CAMERA
    const pitch = defaultPitch(this.mode, sim.hasWeapons)
    view.idle += dt
    if (view.idle < recenterDelay || sim.phase !== 'playing') return
    const robot = sim.controlled
    const goal = { x: robot.direction * FIELD.halfLength, z: 0 }
    const focus = sim.owner === robot || distance(robot, sim.ball) < 1.5 ? goal : sim.ball
    const away = clamp(distance(robot, focus) / 3, 0, 1)
    view.yaw += angleDelta(view.yaw, angleTo(robot, focus)) * damp(recenterRate * away, dt)
    view.pitch = MathUtils.damp(view.pitch, pitch, recenterRate, dt)
  }
}
