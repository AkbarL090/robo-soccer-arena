import { Vector3 } from 'three'
import { findTarget } from '../ai/combatBrain'
import { FIELD } from '../config/field'
import { clamp } from '../match/math'

const FAR = 26
const CHEST = 0.95
const HEAD = 1.5
// Toleransi bidikan dalam meter. Sentuhan jari kurang teliti, jadi lebih longgar.
const ASSIST = { mouse: 0.34, touch: 1 }
const AUTO_CONE = 1.2

const direction = new Vector3()

/** Mengubah crosshair di tengah layar menjadi titik bidik di arena. */
export function updateAim(camera, game) {
  const { sim, aim } = game
  aim.onTarget = false
  if (!sim?.hasWeapons || !sim.controlled || game.replay) return
  const robot = sim.controlled
  const { cameraMode } = game.store.get()

  // Tanpa crosshair, senjata membidik lawan di depan robot secara otomatis.
  if (cameraMode === 'siaran' || (!game.view.locked && !game.isTouch && cameraMode !== 'mata')) {
    const target = findTarget(sim, robot, 12, AUTO_CONE)
    aim.onTarget = Boolean(target)
    if (target) Object.assign(aim.point, { x: target.x, y: CHEST, z: target.z })
    else Object.assign(aim.point, { x: robot.x + Math.sin(robot.facing) * 9, y: 0.7, z: robot.z + Math.cos(robot.facing) * 9 })
    return
  }

  camera.getWorldDirection(direction)
  const from = camera.position
  const reach = direction.y < -0.01 ? Math.min(FAR, (from.y - 0.05) / -direction.y) : FAR
  // Crosshair di belakang robot sendiri tidak boleh membuat peluru berbalik arah.
  const ahead = (x, z) => (x - robot.x) * direction.x + (z - robot.z) * direction.z
  let point = null
  let best = game.isTouch ? ASSIST.touch : ASSIST.mouse
  for (const other of sim.robots) {
    if (other.team === robot.team || other.offline > 0 || ahead(other.x, other.z) < 0.3) continue
    const along = (other.x - from.x) * direction.x + (other.z - from.z) * direction.z
    const flat = direction.x ** 2 + direction.z ** 2
    const t = along / flat
    if (t < 0 || t > FAR) continue
    const side = Math.hypot(from.x + direction.x * t - other.x, from.z + direction.z * t - other.z)
    const y = from.y + direction.y * t
    const vertical = Math.max(0, y - HEAD, -y)
    const miss = Math.max(0, side - 0.28) + vertical
    if (miss >= best) continue
    best = miss
    point = { x: other.x, y: clamp(y, 0.35, 1.3), z: other.z }
  }
  aim.onTarget = Boolean(point)
  if (!point) {
    point = {
      x: clamp(from.x + direction.x * reach, -FIELD.halfLength - 1, FIELD.halfLength + 1),
      y: Math.max(from.y + direction.y * reach, 0.08),
      z: clamp(from.z + direction.z * reach, -FIELD.halfWidth, FIELD.halfWidth),
    }
    if (ahead(point.x, point.z) < 1) {
      point = { x: robot.x + Math.sin(game.view.yaw) * 4, y: 0.3, z: robot.z + Math.cos(game.view.yaw) * 4 }
    }
  }
  Object.assign(aim.point, point)
}
