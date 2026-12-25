import { BALL } from '../config/ball'
import { FIELD, GOAL } from '../config/field'
import { ACTIONS } from '../config/robot'
import { angleDelta, angleTo, clamp, distance, lerp } from '../match/math'

/** Arah tendangan pemain, dibelokkan sedikit ke gawang jika sudah hampir mengarah ke sana. */
export function assistedShotAngle(robot) {
  const { assistAngle, assistStrength } = ACTIONS.kick
  const goalX = robot.direction * FIELD.halfLength
  const forward = Math.sin(robot.facing) * robot.direction
  if (forward <= 0.05) return robot.facing

  const reach = (goalX - robot.x) / Math.sin(robot.facing)
  const crossing = robot.z + Math.cos(robot.facing) * reach
  const inside = GOAL.width / 2 - BALL.radius * 2
  const ideal = angleTo(robot, { x: goalX, z: clamp(crossing, -inside, inside) })
  const delta = angleDelta(robot.facing, ideal)
  return Math.abs(delta) < assistAngle ? robot.facing + delta * assistStrength : robot.facing
}

export function shotVelocity(angle, power) {
  const { minSpeed, maxSpeed, minLift, maxLift } = ACTIONS.kick
  const speed = lerp(minSpeed, maxSpeed, power)
  return { x: Math.sin(angle) * speed, y: lerp(minLift, maxLift, power), z: Math.cos(angle) * speed }
}

/** Rekan yang paling sesuai dengan arah hadap. */
export function choosePassTarget(robot, robots) {
  let best = null
  let bestScore = -Infinity
  for (const mate of robots) {
    if (mate === robot || mate.team !== robot.team) continue
    const alignment = Math.cos(angleDelta(robot.facing, angleTo(robot, mate)))
    const score = alignment - distance(robot, mate) * 0.02 - (mate.role === 'keeper' ? 0.35 : 0)
    if (score > bestScore) {
      best = mate
      bestScore = score
    }
  }
  return best
}

/** Tenaga menyesuaikan jarak, dan bola diarahkan sedikit ke depan lari penerima. */
export function passVelocity(ball, target, drag = BALL.linearDamping) {
  const { arriveSpeed, minSpeed, maxSpeed, lead } = ACTIONS.pass
  const speedFor = (range) => clamp(arriveSpeed + range * drag, minSpeed, maxSpeed)
  const flight = distance(ball, target) / speedFor(distance(ball, target))
  const margin = 0.8
  const aim = {
    x: clamp(target.x + target.vx * flight * lead, -FIELD.halfLength + margin, FIELD.halfLength - margin),
    z: clamp(target.z + target.vz * flight * lead, -FIELD.halfWidth + margin, FIELD.halfWidth - margin),
  }
  const angle = angleTo(ball, aim)
  const speed = speedFor(distance(ball, aim))
  return { x: Math.sin(angle) * speed, y: 0.4, z: Math.cos(angle) * speed }
}

/** Kecepatan bola saat digiring, menuju titik di depan kaki. */
export function dribbleVelocity(robot, ball, dt) {
  const { holdDistance, sprintHoldDistance, gain, maxAcceleration } = BALL.control
  const hold = robot.sprinting ? sprintHoldDistance : holdDistance
  const wantX = robot.vx + (robot.x + Math.sin(robot.facing) * hold - ball.x) * gain
  const wantZ = robot.vz + (robot.z + Math.cos(robot.facing) * hold - ball.z) * gain
  const dx = wantX - ball.vx
  const dz = wantZ - ball.vz
  const change = Math.hypot(dx, dz)
  const scale = change ? Math.min(1, (maxAcceleration * dt) / change) : 0
  return { x: ball.vx + dx * scale, y: ball.vy, z: ball.vz + dz * scale }
}
