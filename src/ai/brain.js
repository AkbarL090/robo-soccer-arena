import { BALL } from '../config/ball'
import { FIELD, GOAL } from '../config/field'
import { ACTIONS } from '../config/robot'
import { angleDelta, angleTo, clamp, distance, distanceToSegment } from '../match/math'
import { interceptPoint } from './situation'

const X = FIELD.halfLength
const Z = FIELD.halfWidth
const SHOT_TARGETS = [-1.55, -0.9, 0, 0.9, 1.55]
const DRIBBLE_ANGLES = [0, 0.4, -0.4, 0.8, -0.8, 1.25, -1.25]

const others = (match, robot) => match.robots.filter((other) => other !== robot)
// Robot yang sedang mati tidak dianggap ancaman.
const opponents = (match, robot) => match.robots.filter((other) => other.team !== robot.team && other.offline <= 0)
const fieldMates = (match, robot) => match.robots.filter((mate) => mate.team === robot.team && mate !== robot && mate.role === 'field')
const nearest = (point, robots) => robots.reduce((min, robot) => Math.min(min, distance(point, robot)), Infinity)
const laneClearance = (from, to, robots) =>
  robots.reduce((min, robot) => Math.min(min, distanceToSegment(robot, from, to)), Infinity)
const insidePitch = (x, z, margin = 1) => ({ x: clamp(x, -X + margin, X - margin), z: clamp(z, -Z + margin, Z - margin) })

const goTo = (target, sprint = false, extra) => ({ target, sprint, intent: null, face: null, ...extra })

function findShot(match, robot, skill) {
  const goalX = robot.direction * X
  const range = distance(robot, { x: goalX, z: 0 })
  if (range > skill.shootRange) return null
  // Dari samping gawang, sudutnya terlalu sempit.
  if (Math.abs(robot.z) > GOAL.width / 2 && Math.abs(goalX - robot.x) < Math.abs(robot.z) * 0.45) return null

  const rivals = opponents(match, robot)
  let best = null
  for (const z of SHOT_TARGETS) {
    const point = { x: goalX, z }
    const clearance = laneClearance(robot, point, rivals)
    const score = Math.min(clearance, 1.4) - Math.abs(z) * 0.03
    if (!best || score > best.score) best = { point, score, clearance }
  }
  const needed = range < 5 ? 0.3 : 0.5
  if (best.clearance < needed) return null
  return { angle: angleTo(robot, best.point), power: clamp(0.3 + range / 16, 0.4, 1) }
}

function findPass(match, robot) {
  const rivals = opponents(match, robot)
  let best = null
  for (const mate of match.robots) {
    if (mate === robot || mate.team !== robot.team || mate.role === 'keeper' || mate.offline > 0) continue
    const range = distance(robot, mate)
    if (range < 2.5 || range > 16) continue
    const clearance = laneClearance(robot, mate, rivals)
    if (clearance < 0.7) continue
    const progress = (mate.x - robot.x) * robot.direction
    const value = progress * 0.07 + Math.min(nearest(mate, rivals), 4) * 0.2 + Math.min(clearance, 2) * 0.2
    if (!best || value > best.value) best = { mate, value }
  }
  return best
}

function dribble(match, robot, skill) {
  const rivals = opponents(match, robot)
  const toGoal = angleTo(robot, { x: robot.direction * X, z: clamp(robot.z, -1.5, 1.5) })
  let best = null
  for (const offset of DRIBBLE_ANGLES) {
    const angle = toGoal + offset
    const point = { x: robot.x + Math.sin(angle) * 3, z: robot.z + Math.cos(angle) * 3 }
    const wall = Math.max(0, Math.abs(point.z) - (Z - 1.2)) + Math.max(0, Math.abs(point.x) - (X - 1))
    const space = Math.min(laneClearance(robot, point, rivals), 2.2)
    const score = Math.cos(offset) * 1.3 + space - wall * 2 - Math.abs(angleDelta(robot.facing, angle)) * 0.15
    if (!best || score > best.score) best = { point, score, space }
  }
  const sprint = best.space > 1.8 && robot.stamina > skill.sprintStamina
  return goTo(insidePitch(best.point.x, best.point.z, 0.7), sprint)
}

function playWithBall(match, robot, skill, random) {
  const rivals = opponents(match, robot)
  const pressure = nearest(robot, rivals)
  const pass = findPass(match, robot)

  if (robot.role === 'keeper') {
    if (pass && (pass.value > 0.9 || pressure < 3)) return kickTo(robot, { type: 'pass', target: pass.mate })
    const lane = [-1, 1].sort((a, b) => clearSide(robot, b, rivals) - clearSide(robot, a, rivals))[0]
    return kickTo(robot, { type: 'kick', angle: angleTo(robot, { x: robot.x + robot.direction * 9, z: lane * 6 }), power: 0.55 })
  }

  const shot = findShot(match, robot, skill)
  if (shot) {
    const angle = shot.angle + (random() + random() - 1) * 2 * skill.aimError
    return kickTo(robot, { type: 'kick', angle, power: shot.power })
  }
  if (pass && ((pressure < 1.9 && pass.value > 0.55) || (pass.value > 1.35 && random() < 0.3))) {
    return kickTo(robot, { type: 'pass', target: pass.mate })
  }
  return dribble(match, robot, skill)
}

const clearSide = (robot, side, rivals) =>
  laneClearance(robot, { x: robot.x + robot.direction * 9, z: side * 6 }, rivals)

function kickTo(robot, intent) {
  const angle = intent.type === 'pass' ? angleTo(robot, intent.target) : intent.angle
  const step = { x: robot.x + Math.sin(angle) * 1.5, z: robot.z + Math.cos(angle) * 1.5 }
  return goTo(step, false, { intent, face: angle })
}

function press(match, robot, skill, random) {
  const { owner, ball } = match
  const ownGoal = { x: -robot.direction * X, z: 0 }
  const range = distance(robot, ball)
  if (range < 1.5 && robot.tackleCooldown <= 0 && random() < skill.aggression) {
    return goTo({ x: ball.x, z: ball.z }, false, { intent: { type: 'tackle' }, face: angleTo(robot, ball) })
  }
  // Menutup jalur lawan ke gawang, bukan sekadar mengejar dari belakang.
  const toGoal = angleTo(owner, ownGoal)
  const lead = range > 3 ? 1.2 : 0.55
  const point = insidePitch(
    owner.x + owner.vx * 0.25 + Math.sin(toGoal) * lead,
    owner.z + owner.vz * 0.25 + Math.cos(toGoal) * lead,
    0.5,
  )
  return goTo(point, range > 2.5 && robot.stamina > skill.sprintStamina)
}

function supportAttack(match, robot, skill) {
  const { ball } = match
  const rivals = opponents(match, robot)
  // Rekan yang sama-sama membuka ruang tidak boleh menuju titik yang sama.
  const taken = fieldMates(match, robot).filter((mate) => mate !== match.owner && mate.plan?.target)
  let best = null
  for (const ahead of [-1, 2.5, 5.5]) {
    for (const z of [-7, -4, 0, 4, 7]) {
      const point = insidePitch(ball.x + robot.direction * ahead, z, 1.8)
      const fromBall = distance(point, ball)
      if (fromBall < 3) continue
      let score = Math.min(nearest(point, rivals), 4) * 0.5 + Math.min(laneClearance(ball, point, rivals), 2) * 0.7
      score += ahead * 0.09 - distance(robot, point) * 0.1 - Math.max(0, fromBall - 8) * 0.15
      if (robot.plan?.target && distance(robot.plan.target, point) < 1.5) score += 0.35
      if (taken.some((mate) => distance(mate.plan.target, point) < 3)) score -= 0.9
      if (!best || score > best.score) best = { point, score }
    }
  }
  const target = best?.point ?? insidePitch(ball.x, -ball.z)
  return goTo(target, distance(robot, target) > 4 && robot.stamina > skill.sprintStamina)
}

function supportDefense(match, robot, skill) {
  const { ball, owner } = match
  const ownGoal = { x: -robot.direction * X, z: 0 }
  // Setiap bek menjaga satu lawan, dimulai dari yang paling dekat ke gawang.
  const threats = opponents(match, robot)
    .filter((other) => other.role !== 'keeper' && other !== owner)
    .sort((a, b) => distance(a, ownGoal) - distance(b, ownGoal))
  const guards = [robot, ...fieldMates(match, robot)]
    .filter((mate) => match.chasers[robot.team] !== mate)
    .sort((a, b) => a.slot - b.slot)
  const threat = threats[guards.indexOf(robot)]
  const danger = threat ?? ball
  // Berdiri di antara ancaman dan gawang, tetapi tetap dekat jalur bola.
  const target = insidePitch(danger.x * 0.62 + ownGoal.x * 0.24 + ball.x * 0.14, danger.z * 0.68 + ball.z * 0.14, 1.2)
  return goTo(target, distance(robot, target) > 4 && robot.stamina > skill.sprintStamina)
}

function keepGoal(match, robot) {
  const { ball, owner } = match
  const side = -robot.direction
  const lineX = side * X
  const area = FIELD.keeperArea
  const towardGoal = ball.vx * side

  // Bola menuju gawang: hadang di titik lintasannya.
  if (!owner && towardGoal > 5) {
    const guardX = lineX - side * 0.6
    const time = (guardX - ball.x) / ball.vx
    if (time > 0 && time < 1.6) {
      const crossing = ball.z + ball.vz * time
      if (Math.abs(crossing) < GOAL.width / 2 + 0.6) {
        return goTo({ x: guardX, z: clamp(crossing, -1.9, 1.9) }, true, { face: angleTo(robot, ball) })
      }
    }
  }

  const inArea = (X - Math.abs(ball.x)) < area.depth && ball.x * side > 0 && Math.abs(ball.z) < area.width / 2
  if (!owner && inArea) {
    const mine = interceptPoint(robot, ball, match.drag)
    const theirs = Math.min(...opponents(match, robot).map((rival) => interceptPoint(rival, ball, match.drag).time))
    if (mine.time < theirs + 0.15) return goTo(mine, true)
  }
  if (owner && owner.team !== robot.team && distance(robot, ball) < 1.35 && robot.tackleCooldown <= 0) {
    return goTo({ x: ball.x, z: ball.z }, false, { intent: { type: 'tackle' }, face: angleTo(robot, ball) })
  }

  const range = distance(ball, { x: lineX, z: 0 })
  const advance = clamp(0.6 + (range - 4) * 0.09, 0.6, 1.8)
  const toBall = angleTo({ x: lineX, z: 0 }, ball)
  const target = {
    x: lineX - side * advance,
    z: clamp(Math.cos(toBall) * advance * 1.15, -1.5, 1.5),
  }
  return goTo(target, false, { face: angleTo(robot, ball) })
}

/** Keputusan satu robot. Mengembalikan rencana yang dijalankan sampai keputusan berikutnya. */
export function think(match, robot, skill, random) {
  const { owner, ball } = match
  if (owner === robot) return playWithBall(match, robot, skill, random)
  if (robot.role === 'keeper') return keepGoal(match, robot)
  if (owner?.team === robot.team) return supportAttack(match, robot, skill)
  if (match.chasers[robot.team] === robot) {
    if (owner) return press(match, robot, skill, random)
    return goTo(interceptPoint(robot, ball, match.drag), robot.stamina > 0.1)
  }
  const mateReceiving = match.receiver?.team === robot.team
  return mateReceiving ? supportAttack(match, robot, skill) : supportDefense(match, robot, skill)
}

/** Menerjemahkan rencana menjadi perintah robot. Dijalankan setiap langkah fisika. */
export function followPlan(match, robot, command) {
  const { plan } = robot
  const dx = plan.target.x - robot.x
  const dz = plan.target.z - robot.z
  const range = Math.hypot(dx, dz)
  const pace = clamp((range - 0.08) / 0.5, 0, 1)
  let x = range ? (dx / range) * pace : 0
  let z = range ? (dz / range) * pace : 0

  // Menghindari robot lain, kecuali saat merebut atau membawa bola.
  const busy = match.owner === robot || match.chasers[robot.team] === robot || robot.role === 'keeper'
  if (!busy) {
    for (const other of others(match, robot)) {
      const gap = distance(robot, other)
      if (gap > 1.3 || gap === 0) continue
      const push = (1.3 - gap) * 0.9
      x += ((robot.x - other.x) / gap) * push
      z += ((robot.z - other.z) / gap) * push
    }
  }

  command.x = x
  command.z = z
  command.sprint = plan.sprint
  command.face = plan.face
  command.kick = null
  command.pass = null
  command.tackle = false

  const { intent } = plan
  if (!intent) return
  const aligned = Math.abs(angleDelta(robot.facing, plan.face)) < 0.3
  if (intent.type === 'tackle') {
    command.face = angleTo(robot, match.ball)
    if (aligned && distance(robot, match.ball) < ACTIONS.tackle.reach + 0.1) {
      command.tackle = true
      plan.intent = null
    }
    return
  }
  if (match.owner !== robot || !aligned) return
  // Menunggu bola benar-benar di depan kaki, supaya tidak mengenai badan sendiri.
  const ballAngle = Math.abs(angleDelta(robot.facing, angleTo(robot, match.ball)))
  if (ballAngle > 0.9 || distance(robot, match.ball) < ACTIONS.kick.reach * 0.2 + BALL.radius) return
  if (intent.type === 'kick') command.kick = { power: intent.power, angle: intent.angle }
  else command.pass = { target: intent.target }
  plan.intent = null
}
