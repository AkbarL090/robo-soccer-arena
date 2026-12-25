import { ACTIONS, ROBOT } from '../config/robot'
import { angleDelta, angleOf, approach, clamp } from '../match/math'

/** Stamina turun saat sprint dan pulih saat tidak. Mengembalikan apakah sprint aktif. */
function updateStamina(robot, wantsSprint, dt) {
  const { drain, recover, resumeAt } = ROBOT.stamina
  if (robot.exhausted && robot.stamina >= resumeAt) robot.exhausted = false
  const sprinting = wantsSprint && !robot.exhausted
  robot.stamina = clamp(robot.stamina + (sprinting ? -drain : recover) * dt, 0, 1)
  if (robot.stamina === 0) robot.exhausted = true
  return sprinting
}

/** Mengubah perintah gerak menjadi kecepatan dan arah hadap baru. */
export function updateLocomotion(robot, command, hasBall, dt) {
  const { action } = robot
  // Dash melaju lurus tanpa bisa dibelokkan.
  if (robot.dash > 0) return
  let { x, z } = command
  const length = Math.hypot(x, z)
  if (length > 1) {
    x /= length
    z /= length
  }
  const moving = length > 0.05
  robot.sprinting = updateStamina(robot, command.sprint && moving && robot.stagger <= 0, dt)

  let speed = robot.sprinting ? ROBOT.sprintSpeed : ROBOT.walkSpeed
  if (hasBall) speed *= ROBOT.dribbleSpeedFactor
  if (robot.stagger > 0 || robot.recovery > 0) speed *= ACTIONS.stagger.speedFactor

  let targetX = x * speed
  let targetZ = z * speed
  let acceleration = ROBOT.acceleration
  if (action?.type === 'tackle' && action.time < ACTIONS.tackle.activeTo) {
    targetX = Math.sin(robot.facing) * ACTIONS.tackle.lungeSpeed
    targetZ = Math.cos(robot.facing) * ACTIONS.tackle.lungeSpeed
    acceleration *= 3
  }

  // Percepatan dibatasi sebagai vektor, supaya gerak diagonal tidak lebih cepat.
  const dx = targetX - robot.vx
  const dz = targetZ - robot.vz
  const change = Math.hypot(dx, dz)
  const scale = change ? Math.min(1, (acceleration * dt) / change) : 0
  robot.vx += dx * scale
  robot.vz += dz * scale

  const canTurn = action?.type !== 'tackle' && robot.stagger <= 0
  const aiming = robot.aimTime > 0
  const desired = aiming ? robot.aimFacing : (command.face ?? (moving ? angleOf(x, z) : null))
  if (canTurn && desired !== null) {
    const rate = ROBOT.turnRate * (aiming ? 2.5 : hasBall ? ROBOT.dribbleTurnFactor : 1)
    robot.facing += approach(0, angleDelta(robot.facing, desired), rate * dt)
  }
}
