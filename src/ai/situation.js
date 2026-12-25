import { BALL } from '../config/ball'
import { FIELD } from '../config/field'
import { ROBOT } from '../config/robot'
import { clamp, distance } from '../match/math'

/** Perkiraan posisi bola di lantai setelah t detik. */
export function predictBall(ball, t, drag = BALL.linearDamping) {
  const travel = (1 - Math.exp(-drag * t)) / drag
  return {
    x: clamp(ball.x + ball.vx * travel, -FIELD.halfLength + 0.3, FIELD.halfLength - 0.3),
    z: clamp(ball.z + ball.vz * travel, -FIELD.halfWidth + 0.3, FIELD.halfWidth - 0.3),
  }
}

/** Titik dan waktu tercepat bagi robot untuk mencapai bola. */
export function interceptPoint(robot, ball, drag) {
  for (let t = 0; t <= 2.4; t += 0.12) {
    const point = predictBall(ball, t, drag)
    if (distance(robot, point) - BALL.control.reach * 0.6 <= ROBOT.sprintSpeed * t) return { ...point, time: t }
  }
  const point = predictBall(ball, 2.4, drag)
  return { ...point, time: 2.4 + distance(robot, point) / ROBOT.sprintSpeed }
}

/** Memilih satu pengejar bola per tim, dengan jeda agar peran tidak berganti terus. */
export function chooseChaser(match, team) {
  const { owner, receiver } = match
  if (owner?.team === team) return owner
  if (receiver?.team === team) return receiver
  let best = null
  let bestTime = Infinity
  for (const robot of match.robots) {
    if (robot.team !== team || robot.role === 'keeper' || robot.offline > 0) continue
    let { time } = interceptPoint(robot, match.ball, match.drag)
    if (match.chasers[team] === robot) time -= 0.35
    if (match.isHuman(robot)) time -= 0.3
    if (robot.stagger > 0) time += 0.5
    if (time < bestTime) {
      best = robot
      bestTime = time
    }
  }
  return best
}
