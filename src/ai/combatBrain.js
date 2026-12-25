import { SKILLS, WEAPONS } from '../config/weapons'
import { angleDelta, angleTo, distance, distanceToSegment } from '../match/math'

const SIGHT = 12
const CHEST = 0.95
const ready = (robot, id) => robot.ammo[id] > 0 && (robot.weapon !== id || robot.reload <= 0)

/** Tidak menembak jika rekan sendiri berdiri di jalur peluru. */
const isClear = (match, robot, target) =>
  match.robots.every(
    (mate) => mate === robot || mate.team !== robot.team || mate.offline > 0 || distanceToSegment(mate, robot, target) > 0.45,
  )

/** Lawan yang paling layak ditembak: pembawa bola lebih dulu, lalu yang terdekat. */
export function findTarget(match, robot, sight = SIGHT, cone = Math.PI) {
  let best = null
  let bestScore = Infinity
  for (const other of match.robots) {
    if (other.team === robot.team || other.offline > 0) continue
    const range = distance(robot, other)
    if (range > sight || Math.abs(angleDelta(robot.facing, angleTo(robot, other))) > cone) continue
    const score = range - (match.owner === other ? 6 : 0) + (other.shield > 0 ? 8 : 0)
    if (score < bestScore) {
      best = other
      bestScore = score
    }
  }
  return best
}

function chooseWeapon(match, robot, target) {
  const range = distance(robot, target)
  if (match.owner === target && ready(robot, 'magnet') && range < WEAPONS.magnet.range * 0.7) return 'magnet'
  if (ready(robot, 'dorong') && range < 8) return 'dorong'
  return 'pulsa'
}

/** Keputusan tempur, dibuat bersamaan dengan keputusan posisi. */
export function thinkCombat(match, robot, skill, random) {
  robot.fight = null
  if (match.owner === robot) return
  if (robot.role === 'keeper' && distance(robot, match.ball) > 9) return

  // Menarik bola liar yang tidak dijaga siapa pun.
  const { ball } = match
  const gap = distance(robot, ball)
  if (!match.owner && gap > 3 && gap < 9 && ball.charged <= 0 && robot.homeWeapon === 'magnet' && ready(robot, 'magnet') && random() < skill.fireChance) {
    robot.fight = { target: ball, weapon: 'magnet', shots: 1 }
    return
  }
  const target = findTarget(match, robot)
  const eager = target && match.owner === target ? 1.6 : 0.8
  if (!target || random() > skill.fireChance * eager || !isClear(match, robot, target)) return
  const weapon = chooseWeapon(match, robot, target)
  robot.fight = {
    target,
    weapon,
    shots: weapon === 'pulsa' ? 3 + Math.floor(random() * 4) : 1,
    error: () => (random() + random() - 1) * 2 * skill.weaponError,
  }
}

export function thinkSkill(match, robot, skill, random, command) {
  if (random() > skill.skillChance) return
  const { owner, ball } = match
  if (owner === robot) {
    if (robot.plan?.intent?.type === 'kick' && robot.role !== 'keeper' && robot.energy >= SKILLS.petir.cost) command.skill = true
    return
  }
  const thunderComing = ball.charged > 0 && ball.chargedBy.team !== robot.team && distance(robot, ball) < 9
  const inTrouble = robot.battery < 45 && robot.sinceHit < 1
  if ((thunderComing && robot.role === 'keeper') || inTrouble) command.skill = true
  else if (match.chasers[robot.team] === robot && robot.energy > 60 && distance(robot, ball) > 3.5) command.dash = true
}

/** Menerjemahkan rencana tempur menjadi perintah tembak. */
export function followFight(match, robot, command) {
  const { fight } = robot
  if (!fight || match.owner === robot) return
  if (robot.weapon !== fight.weapon) {
    command.weapon = fight.weapon
    return
  }
  if (fight.shots <= 0 || fight.target.offline > 0) {
    robot.fight = null
    return
  }
  if (!match.combat.canFire(robot)) return
  const { target } = fight
  const speed = WEAPONS[fight.weapon].speed ?? Infinity
  const lead = distance(robot, target) / speed
  const error = (fight.error?.() ?? 0) * distance(robot, target)
  command.fire = {
    x: target.x + target.vx * lead + error,
    y: target === match.ball ? target.y : CHEST,
    z: target.z + target.vz * lead - error,
  }
  fight.shots--
}
