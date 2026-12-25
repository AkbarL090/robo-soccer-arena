import { ROBOT } from '../config/robot'
import { angleDelta, angleOf, clamp, lerp } from '../match/math'
import { applyPose, composePose, createPose, strideRate } from './poses'

const BLEND_RATE = 18
const MAX_DELTA = 0.1
const TURN = Math.PI * 2

/** Menghaluskan pose sebuah robot dan menempatkan modelnya. */
export class RobotAnimator {
  pose = createPose()
  target = createPose()
  phase = 0
  time = 0

  constructor(model) {
    this.model = model
  }

  update(robot, game) {
    const { stage, alpha, viewDelta } = game
    const { group, weapon } = this.model
    this.model.wear(robot.skin)
    weapon.mesh.visible = Boolean(stage.hasWeapons)
    if (stage.hasWeapons) weapon.show(robot.weapon, robot.finish)
    group.visible = !(game.isFirstPerson && stage.controlled === robot)
    const { previous } = robot
    group.position.set(lerp(previous.x, robot.x, alpha), 0, lerp(previous.z, robot.z, alpha))
    group.rotation.y = previous.facing + angleDelta(previous.facing, robot.facing) * alpha
    if (viewDelta === 0) return

    const dt = Math.min(viewDelta, MAX_DELTA)
    const speed = Math.hypot(robot.vx, robot.vz)
    const heading = angleDelta(robot.facing, angleOf(robot.vx, robot.vz))
    this.time += dt
    const stride = this.phase
    this.phase += strideRate(speed) * dt
    const stepped = Math.floor(stride / Math.PI) !== Math.floor(this.phase / Math.PI)
    if (stepped && speed > 1 && !stage.isReplay) {
      game.audio.step(robot, clamp(speed / ROBOT.sprintSpeed, 0, 1))
      game.effects.footstep(robot, speed)
    }
    composePose(this.target, {
      robot,
      time: this.time,
      phase: this.phase,
      speed,
      forward: Math.cos(heading),
      side: Math.sin(heading),
      mood: moodOf(robot, stage),
      isArmed: Boolean(stage.hasWeapons),
    })

    // Selalu lewat jalan terpendek, supaya putaran emote tidak terlihat mundur di akhir.
    for (const key of ['spin', 'flip']) this.pose[key] -= TURN * Math.round((this.pose[key] - this.target[key]) / TURN)
    const blend = 1 - Math.exp(-BLEND_RATE * (robot.action ? 2 : 1) * dt)
    for (const key in this.pose) this.pose[key] = lerp(this.pose[key], this.target[key], clamp(blend, 0, 1))
    applyPose(this.pose, this.model)
  }
}

function moodOf(robot, sim) {
  if (sim.phase === 'goal') return robot.team === sim.lastScorer ? 'menang' : 'kalah'
  if (sim.phase !== 'finished' || sim.score.A === sim.score.B) return null
  const winner = sim.score.A > sim.score.B ? 'A' : 'B'
  return robot.team === winner ? 'menang' : 'kalah'
}
