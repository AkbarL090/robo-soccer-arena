import { BALL } from '../config/ball'
import { COLLISION } from '../config/colliders'
import { FIELD, GOAL } from '../config/field'
import { ACTIONS, ROBOT } from '../config/robot'
import { BATTERY, ENERGY, HOME_WEAPONS, SKILLS, WEAPONS, WEAPON_IDS } from '../config/weapons'
import { angleTo, clamp, distance } from './math'

const MUZZLE = { side: 0.27, height: 0.98, forward: 0.42 }
const BODY_TOP = ROBOT.height + 0.06
const CHEST = 0.95
const AIM_HOLD = 0.4

export const createCombatState = (slot) => ({
  homeWeapon: HOME_WEAPONS[slot],
  weapon: HOME_WEAPONS[slot],
  ammo: Object.fromEntries(WEAPON_IDS.map((id) => [id, WEAPONS[id].magazine])),
  reload: 0,
  fireIn: 0,
  aimTime: 0,
  aimFacing: 0,
  battery: BATTERY.max,
  sinceHit: 99,
  offline: 0,
  shield: 0,
  dash: 0,
  thunder: 0,
  energy: ENERGY.start,
})

/** Titik keluar peluru di lengan kanan, untuk arah bidik tertentu. */
export function muzzleOf(robot, angle) {
  const { side, height, forward } = MUZZLE
  return {
    x: robot.x - Math.cos(angle) * side + Math.sin(angle) * forward,
    y: height,
    z: robot.z + Math.sin(angle) * side + Math.cos(angle) * forward,
  }
}

const isOutside = ({ x, y, z }) => {
  if (y < 0 || Math.abs(z) > FIELD.halfWidth) return true
  if (Math.abs(x) <= FIELD.halfLength) return false
  const inGoal = Math.abs(z) < GOAL.width / 2 && y < GOAL.height
  return !inGoal || Math.abs(x) > FIELD.halfLength + GOAL.depth
}

/** Senjata, baterai, dan skill. Semua perubahan dilaporkan lewat sim.onEvent. */
export class Combat {
  projectiles = []

  constructor(sim) {
    this.sim = sim
  }

  reset() {
    this.projectiles = []
    this.sim.robots.forEach((robot) => {
      const { energy, weapon } = robot
      Object.assign(robot, createCombatState(robot.slot), { energy, weapon })
    })
  }

  emit(type, data) {
    this.sim.onEvent({ type, ...data })
  }

  gainEnergy(robot, amount) {
    robot.energy = Math.min(ENERGY.max, robot.energy + amount)
  }

  // ---------- Pembaruan ----------

  updateRobot(robot, command, dt) {
    robot.sinceHit += dt
    robot.fireIn = Math.max(0, robot.fireIn - dt)
    robot.aimTime = Math.max(0, robot.aimTime - dt)
    robot.shield = Math.max(0, robot.shield - dt)
    robot.dash = Math.max(0, robot.dash - dt)
    robot.thunder = Math.max(0, robot.thunder - dt)
    this.updateReload(robot, dt)

    if (robot.offline > 0) {
      robot.offline -= dt
      if (robot.offline <= 0) this.reboot(robot)
      return
    }
    this.gainEnergy(robot, ENERGY.perSecond * dt)
    if (robot.sinceHit > BATTERY.regenDelay) robot.battery = Math.min(BATTERY.max, robot.battery + BATTERY.regen * dt)

    if (command.weapon) this.selectWeapon(robot, command.weapon)
    if (command.dash) this.dash(robot, command)
    if (command.skill) this.useSkill(robot)
    if (command.fire) this.fire(robot, command.fire)
  }

  updateReload(robot, dt) {
    if (robot.reload <= 0) return
    robot.reload -= dt
    if (robot.reload <= 0) {
      robot.reload = 0
      robot.ammo[robot.weapon] = WEAPONS[robot.weapon].magazine
    }
  }

  step(dt) {
    const { ball } = this.sim
    if (ball.charged > 0) this.updateChargedBall(dt)
    this.projectiles = this.projectiles.filter((shot) => this.advance(shot, dt))
  }

  // ---------- Menembak ----------

  selectWeapon(robot, id) {
    if (!WEAPONS[id] || robot.weapon === id) return
    robot.weapon = id
    robot.fireIn = 0.25
    // Senjata yang kosong mulai diisi ulang saat dipegang.
    robot.reload = robot.ammo[id] > 0 ? 0 : WEAPONS[id].reload
    this.emit('weapon', { robot })
  }

  /** Pembawa bola tidak bisa menembak, supaya operan dan kerja sama tetap penting. */
  canFire(robot) {
    return robot.offline <= 0 && robot.stagger <= 0 && !robot.action && robot.fireIn <= 0 && robot.reload <= 0 && this.sim.owner !== robot
  }

  fire(robot, aim) {
    if (!this.canFire(robot)) return
    const weapon = WEAPONS[robot.weapon]
    const angle = angleTo(robot, aim)
    const from = muzzleOf(robot, angle)
    let dx = aim.x - from.x
    let dy = aim.y - from.y
    let dz = aim.z - from.z
    const jitter = () => (this.sim.random() - 0.5) * 2 * weapon.spread
    const length = Math.hypot(dx, dy, dz) || 1
    dx = dx / length + jitter()
    dy = dy / length + jitter() * 0.5
    dz = dz / length + jitter()

    robot.aimFacing = angle
    robot.aimTime = AIM_HOLD
    robot.fireIn = weapon.interval
    robot.ammo[robot.weapon]--
    if (robot.ammo[robot.weapon] <= 0) robot.reload = weapon.reload
    this.emit('fire', { robot, weapon: robot.weapon, from })

    if (weapon.kind === 'hook') this.castHook(robot, weapon, from, { x: dx, y: dy, z: dz })
    else {
      this.projectiles.push({
        weapon: robot.weapon, robot, team: robot.team, ...from,
        vx: dx * weapon.speed, vy: dy * weapon.speed, vz: dz * weapon.speed, life: weapon.life,
      })
    }
  }

  /** Mengembalikan false jika peluru sudah habis atau mengenai sesuatu. */
  advance(shot, dt) {
    const weapon = WEAPONS[shot.weapon]
    shot.life -= dt
    shot.x += shot.vx * dt
    shot.y += shot.vy * dt
    shot.z += shot.vz * dt
    if (shot.life <= 0) {
      if (weapon.kind === 'blast') this.explode(shot, weapon)
      return false
    }

    const target = this.sim.robots.find(
      (robot) =>
        robot.team !== shot.team && robot.offline <= 0 && shot.y < BODY_TOP && distance(robot, shot) < ROBOT.radius + weapon.radius + 0.06,
    )
    const { ball, owner } = this.sim
    const hitsBall =
      owner?.team !== shot.team && Math.hypot(ball.x - shot.x, ball.y - shot.y, ball.z - shot.z) < BALL.radius + weapon.radius + 0.08
    if (!target && !hitsBall && !isOutside(shot)) return true

    if (weapon.kind === 'blast') this.explode(shot, weapon)
    else {
      const speed = Math.hypot(shot.vx, shot.vz) || 1
      const direction = { x: shot.vx / speed, z: shot.vz / speed }
      if (target) this.hit(target, shot.robot, weapon.damage, direction, weapon.push)
      else if (hitsBall && !owner) this.pushBall(direction, weapon.ballPush, 0.15)
      this.emit('impact', { x: shot.x, y: shot.y, z: shot.z, team: shot.team, solid: !target })
    }
    return false
  }

  explode(shot, weapon) {
    const { sim } = this
    this.emit('explode', { x: shot.x, y: Math.max(shot.y, 0.1), z: shot.z, team: shot.team })
    for (const robot of sim.robots) {
      if (robot.team === shot.team || robot.offline > 0) continue
      const range = distance(robot, shot)
      if (range > weapon.blast) continue
      const strength = 1 - (range / weapon.blast) * 0.6
      const direction = range > 0.05 ? { x: (robot.x - shot.x) / range, z: (robot.z - shot.z) / range } : { x: Math.sign(shot.vx) || 1, z: 0 }
      this.hit(robot, shot.robot, weapon.damage * strength, direction, weapon.push * strength)
    }
    const range = distance(sim.ball, shot)
    if (range > weapon.blast || sim.owner) return
    const strength = 1 - (range / weapon.blast) * 0.6
    const speed = Math.hypot(shot.vx, shot.vz) || 1
    // Dekat pusat ledakan, bola ikut arah peluru. Jauh dari pusat, bola menjauhi ledakan.
    const away = clamp(range / 0.6, 0, 1)
    const direction = {
      x: ((sim.ball.x - shot.x) / (range || 1)) * away + (shot.vx / speed) * (1 - away * 0.5),
      z: ((sim.ball.z - shot.z) / (range || 1)) * away + (shot.vz / speed) * (1 - away * 0.5),
    }
    const length = Math.hypot(direction.x, direction.z) || 1
    this.pushBall({ x: direction.x / length, z: direction.z / length }, weapon.ballPush * strength, 0.28)
  }

  pushBall(direction, speed, lift) {
    const { ball } = this.sim
    ball.vx += direction.x * speed
    ball.vz += direction.z * speed
    ball.vy += speed * lift
    ball.body.setLinvel({ x: ball.vx, y: ball.vy, z: ball.vz }, true)
  }

  /** Kait menarik bola bebas atau lawan pertama yang berada di jalurnya. */
  castHook(robot, weapon, from, direction) {
    const { sim } = this
    let best = { along: weapon.range, target: null }
    const test = (target, y) => {
      const x = target.x - from.x
      const h = y - from.y
      const z = target.z - from.z
      const along = x * direction.x + h * direction.y + z * direction.z
      if (along < 0 || along >= best.along) return
      const side = Math.hypot(x - direction.x * along, h - direction.y * along, z - direction.z * along)
      if (side < weapon.width) best = { along, target }
    }
    sim.robots.forEach((other) => {
      if (other.team !== robot.team && other.offline <= 0) test(other, CHEST)
    })
    if (!sim.owner && sim.ball.charged <= 0) test(sim.ball, sim.ball.y)

    const { target } = best
    const end = target
      ? { x: target.x, y: target === sim.ball ? sim.ball.y : CHEST, z: target.z }
      : { x: from.x + direction.x * best.along, y: from.y + direction.y * best.along, z: from.z + direction.z * best.along }
    this.emit('hook', { robot, from, to: end, caught: Boolean(target) })
    if (!target) return

    const range = distance(robot, target) || 1
    const back = { x: (robot.x - target.x) / range, z: (robot.z - target.z) / range }
    if (target === sim.ball) {
      const speed = clamp(range * 2.2, 5, weapon.ballPush)
      const velocity = { x: back.x * speed, y: 0.5, z: back.z * speed }
      Object.assign(sim.ball, { vx: velocity.x, vy: velocity.y, vz: velocity.z })
      sim.ball.body.setLinvel(velocity, true)
      sim.setReceiver(robot, 1)
    } else this.hit(target, robot, weapon.damage, back, weapon.push, true)
  }

  // ---------- Terkena serangan ----------

  hit(target, source, damage, direction, push, dropsBall = false) {
    const { sim } = this
    if (target.shield > 0) {
      this.emit('blocked', { robot: target, source })
      return
    }
    target.vx += direction.x * push
    target.vz += direction.z * push
    target.battery -= damage * (target.role === 'keeper' ? BATTERY.keeperArmor : 1)
    target.sinceHit = 0
    if (source) this.gainEnergy(source, ENERGY.hit)
    this.emit('hit', { robot: target, source, damage })

    if (sim.owner === target && (dropsBall || damage >= BATTERY.dropDamage)) {
      sim.owner = null
      target.ballCooldown = 0.45
      target.charge = 0
    }
    if (target.battery <= 0) this.knockOut(target, source)
  }

  knockOut(robot, source) {
    const { sim } = this
    Object.assign(robot, { battery: 0, offline: BATTERY.offlineTime, action: null, charge: 0, thunder: 0, dash: 0, plan: null })
    if (sim.owner === robot) sim.owner = null
    if (sim.receiver === robot) sim.receiver = null
    if (source) this.gainEnergy(source, ENERGY.knockout)
    this.emit('knockout', { robot, source })
    if (sim.controlled === robot) sim.switchPlayer()
  }

  reboot(robot) {
    Object.assign(robot, { offline: 0, battery: BATTERY.max, shield: BATTERY.rebootShield, sinceHit: 0 })
    this.emit('reboot', { robot })
  }

  // ---------- Skill ----------

  spend(robot, skill) {
    if (robot.energy < SKILLS[skill].cost || robot.stagger > 0) return false
    robot.energy -= SKILLS[skill].cost
    this.emit('skill', { robot, skill })
    return true
  }

  dash(robot, { x, z }) {
    if (robot.dash > 0 || robot.action || !this.spend(robot, 'dash')) return
    const length = Math.hypot(x, z)
    const direction = length > 0.1 ? { x: x / length, z: z / length } : { x: Math.sin(robot.facing), z: Math.cos(robot.facing) }
    robot.dash = SKILLS.dash.time
    robot.vx = direction.x * SKILLS.dash.speed
    robot.vz = direction.z * SKILLS.dash.speed
  }

  /** Satu tombol: dengan bola menyiapkan Tendangan Petir, tanpa bola menyalakan Perisai. */
  useSkill(robot) {
    if (this.sim.owner === robot) {
      if (robot.thunder <= 0 && this.spend(robot, 'petir')) robot.thunder = SKILLS.petir.time
    } else if (robot.shield <= 0 && this.spend(robot, 'perisai')) robot.shield = SKILLS.perisai.time
  }

  /** Tendangan Petir menembus robot. Hanya perisai yang bisa menghentikannya. */
  chargeBall(robot) {
    const { ball } = this.sim
    robot.thunder = 0
    ball.charged = SKILLS.petir.chargedTime
    ball.chargedBy = robot
    ball.struck = new Set()
    ball.collider.setCollisionGroups(COLLISION.ballCharged)
    this.emit('thunder', { robot })
  }

  endCharge() {
    const { ball } = this.sim
    ball.charged = 0
    ball.collider.setCollisionGroups(COLLISION.ball)
  }

  updateChargedBall(dt) {
    const { sim } = this
    const { ball } = sim
    ball.charged -= dt
    const speed = Math.hypot(ball.vx, ball.vz)
    if (ball.charged <= 0 || speed < 6) {
      this.endCharge()
      return
    }
    for (const robot of sim.robots) {
      if (robot.team === ball.chargedBy.team || robot.offline > 0 || ball.struck.has(robot)) continue
      if (ball.y > BODY_TOP || distance(robot, ball) > ROBOT.radius + BALL.radius + 0.15) continue
      ball.struck.add(robot)
      if (robot.shield > 0) {
        this.emit('blocked', { robot, source: ball.chargedBy })
        this.endCharge()
        ball.vx *= -0.3
        ball.vz *= -0.3
        ball.body.setLinvel({ x: ball.vx, y: 1, z: ball.vz }, true)
        return
      }
      const direction = { x: ball.vx / speed, z: ball.vz / speed }
      robot.stagger = ACTIONS.stagger.duration
      this.hit(robot, ball.chargedBy, SKILLS.petir.damage, direction, SKILLS.petir.push)
    }
  }
}
