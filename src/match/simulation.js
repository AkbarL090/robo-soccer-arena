import { BALL } from '../config/ball'
import { COLLISION } from '../config/colliders'
import { DEFAULT_DIFFICULTY, DIFFICULTIES, TEAMMATE_DIFFICULTY } from '../config/ai'
import { FIELD, GOAL } from '../config/field'
import { MATCH } from '../config/match'
import { ACTIONS, ROBOT } from '../config/robot'
import { assistedShotAngle, choosePassTarget, dribbleVelocity, passVelocity, shotVelocity } from '../ball/actions'
import { chooseChaser } from '../ai/situation'
import { followPlan, think } from '../ai/brain'
import { followFight, thinkCombat, thinkSkill } from '../ai/combatBrain'
import { DEFAULT_WEAPON, ENERGY, HOME_WEAPONS, SKILLS, WEAPONS } from '../config/weapons'
import { updateLocomotion } from '../robot/locomotion'
import { Combat, createCombatState } from './combat'
import { angleDelta, angleTo, clamp, distance } from './math'
import { Pilots } from './pilots'
import { ATTACK_DIRECTION, goalScoredBy, kickoffPosition, lineupPosition, opponentOf } from './rules'

// Sedikit di atas lantai, supaya badan tidak bergesekan dengan lantai.
const ROBOT_Y = ROBOT.height / 2 + 0.03
const BALL_REST = BALL.radius
const BOUNCE_COOLDOWN = 0.06
const MIN_BOUNCE = 1.6
export const ONE_SHOT = { kick: null, pass: null, tackle: false, fire: null, skill: false, dash: false }
export const emptyCommand = () => ({ x: 0, z: 0, sprint: false, face: null, ...ONE_SHOT })

/**
 * Inti permainan tanpa React dan tanpa tampilan.
 * Fase: menu, countdown, playing, goal, finished. Jeda diatur dengan berhenti memanggil step().
 */
export class MatchSimulation {
  constructor({ rapier, world, random = Math.random, onEvent = () => {} }) {
    this.rapier = rapier
    this.world = world
    this.random = random
    this.onEvent = onEvent
    this.difficulty = DEFAULT_DIFFICULTY
    this.phase = 'menu'
    this.phaseTime = 0
    this.timeLeft = MATCH.duration
    this.score = { A: 0, B: 0 }
    this.kickingTeam = 'A'
    this.lastScorer = null
    this.owner = null
    this.receiver = null
    this.receiverTime = 0
    this.controlled = null
    this.chasers = { A: null, B: null }
    this.chaserTimer = 0
    this.contest = 0
    this.stuck = { x: 0, z: 0, time: 0 }
    this.playerCommand = emptyCommand()
    this.autoSwitch = false
    // Main bareng: setiap orang memegang satu robot tetap, tanpa ganti pemain.
    this.isShared = false
    this.pilots = new Pilots()
    this.autoSwitchTimer = 0
    this.bounceCooldown = 0

    this.drag = BALL.linearDamping
    this.hasWeapons = false
    // Senjata pilihan pemain, dibawa oleh robot mana pun yang sedang dikendalikan.
    this.playerWeapon = DEFAULT_WEAPON

    this.robots = []
    this.ball = this.createBall(rapier)
    this.combat = new Combat(this)
    this.setTeamSize(3)
  }

  /** Sifat bola di arena tertentu: gravitasi, hambatan, dan pantulan. */
  setArena({ gravity, drag, bounce }) {
    this.drag = drag
    this.world.gravity = { x: 0, y: -gravity, z: 0 }
    this.ball.body.setLinearDamping(drag)
    this.ball.collider.setRestitution(bounce)
  }

  /** Mengganti jumlah robot per tim. Hanya dipanggil di luar pertandingan. */
  setTeamSize(size) {
    if (this.robots.length === size * 2) return
    this.controlled = null
    this.owner = null
    this.robots.forEach((robot) => this.world.removeRigidBody(robot.body))
    const slots = Array.from({ length: size }, (_, slot) => slot)
    this.robots = ['A', 'B'].flatMap((team) => slots.map((slot) => this.createRobot(this.rapier, team, slot)))
    this.placeForKickoff()
    if (this.phase === 'menu') this.placeLineup()
  }

  createRobot(rapier, team, slot) {
    const body = this.world.createRigidBody(
      rapier.RigidBodyDesc.dynamic()
        .setTranslation(slot, ROBOT_Y, team === 'A' ? -2 : 2)
        .lockRotations()
        .enabledTranslations(true, false, true)
        .setCanSleep(false),
    )
    const half = ROBOT.height / 2 - ROBOT.radius
    this.world.createCollider(
      rapier.ColliderDesc.capsule(half, ROBOT.radius)
        .setMass(ROBOT.mass)
        .setFriction(0)
        .setFrictionCombineRule(rapier.CoefficientCombineRule.Min)
        .setRestitution(0.1)
        .setCollisionGroups(COLLISION.robot),
      body,
    )
    return {
      id: `${team}${slot + 1}`,
      team,
      slot,
      role: slot === 0 ? 'keeper' : 'field',
      direction: ATTACK_DIRECTION[team],
      body,
      x: 0, z: 0, vx: 0, vz: 0, facing: 0,
      previous: { x: 0, z: 0, facing: 0 },
      stamina: 1,
      exhausted: false,
      sprinting: false,
      action: null,
      charge: 0,
      stagger: 0,
      recovery: 0,
      tackleCooldown: 0,
      ballCooldown: 0,
      saveCooldown: 0,
      command: emptyCommand(),
      plan: null,
      fight: null,
      thinkIn: 0,
      homeWeapon: HOME_WEAPONS[team][slot],
      weapon: HOME_WEAPONS[team][slot],
      ...createCombatState(),
    }
  }

  createBall(rapier) {
    const body = this.world.createRigidBody(
      rapier.RigidBodyDesc.dynamic()
        .setTranslation(0, BALL_REST, 0)
        .setLinearDamping(BALL.linearDamping)
        .setAngularDamping(BALL.angularDamping)
        .setCcdEnabled(true)
        .setCanSleep(false),
    )
    const collider = this.world.createCollider(
      rapier.ColliderDesc.ball(BALL.radius)
        .setMass(BALL.mass)
        .setFriction(BALL.friction)
        .setRestitution(BALL.restitution)
        .setCollisionGroups(COLLISION.ball),
      body,
    )
    return {
      body,
      collider,
      charged: 0,
      chargedBy: null,
      x: 0, y: BALL_REST, z: 0, vx: 0, vy: 0, vz: 0,
      rotation: { x: 0, y: 0, z: 0, w: 1 },
      previous: { x: 0, y: BALL_REST, z: 0 },
    }
  }

  // ---------- Alur pertandingan ----------

  start(difficulty = this.difficulty, { withPlayer = true, hasWeapons = false } = {}) {
    this.hasWeapons = hasWeapons
    this.difficulty = difficulty
    this.score = { A: 0, B: 0 }
    this.timeLeft = MATCH.duration
    this.kickingTeam = 'A'
    this.lastScorer = null
    this.controlled = null
    this.robots.forEach((robot) => {
      robot.weapon = robot.homeWeapon
      robot.stamina = 1
      robot.exhausted = false
      robot.energy = ENERGY.start
    })
    this.placeForKickoff()
    this.setControlled(withPlayer ? this.robots[1] : null)
    this.setPhase('countdown', MATCH.countdown)
  }

  toMenu() {
    this.pilots.clear()
    this.isShared = false
    this.setControlled(null)
    this.placeForKickoff()
    this.placeLineup()
    this.setPhase('menu')
  }

  /** Kedua tim berbaris menghadap kamera menu. */
  placeLineup() {
    this.robots.forEach((robot) => this.placeRobot(robot, lineupPosition(robot)))
    this.placeBall(0, BALL_REST, 1.5)
  }

  placeRobot(robot, spot) {
    Object.assign(robot, spot)
    Object.assign(robot.previous, spot)
    robot.body.setTranslation({ x: spot.x, y: ROBOT_Y, z: spot.z }, true)
    robot.body.setLinvel({ x: 0, y: 0, z: 0 }, true)
  }

  robotById(id) {
    return this.robots.find((robot) => robot.id === id) ?? null
  }

  isHuman(robot) {
    return robot === this.controlled || this.pilots.has(robot)
  }

  setPhase(phase, time = 0) {
    this.phase = phase
    this.phaseTime = time
    this.onEvent({ type: 'phase', phase })
  }

  setControlled(robot) {
    if (this.controlled === robot) return
    if (this.controlled) {
      this.controlled.charge = 0
      this.controlled.plan = null
      this.controlled.thinkIn = 0
      if (!this.isShared) this.equip(this.controlled, this.controlled.homeWeapon)
    }
    this.controlled = robot
    if (robot) this.equip(robot, this.playerWeapon)
    this.onEvent({ type: 'control', robot })
  }

  equip(robot, weapon) {
    robot.weapon = weapon
    // Isi ulang yang sedang berjalan milik senjata sebelumnya.
    robot.reload = robot.ammo[weapon] > 0 ? 0 : WEAPONS[weapon].reload
  }

  /** Kendali berpindah ke rekan yang paling dekat dengan bola. */
  switchPlayer() {
    if (!this.controlled || this.isShared) return
    const mates = this.robots.filter((robot) => robot.team === this.controlled.team && robot !== this.controlled && robot.offline <= 0)
    if (!mates.length) return
    mates.sort((a, b) => distance(a, this.ball) - distance(b, this.ball))
    this.setControlled(mates[0])
  }

  placeForKickoff() {
    this.combat.reset()
    this.combat.endCharge()
    for (const robot of this.robots) {
      Object.assign(robot, {
        vx: 0, vz: 0, action: null, charge: 0, stagger: 0, recovery: 0,
        tackleCooldown: 0, ballCooldown: 0, saveCooldown: 0, sprinting: false, plan: null, fight: null,
        thinkIn: this.random() * 0.2,
      })
      this.placeRobot(robot, kickoffPosition(robot.team, robot.slot, this.kickingTeam))
    }
    this.owner = null
    this.receiver = null
    this.chasers = { A: null, B: null }
    this.placeBall(0, BALL_REST, 0)
  }

  placeBall(x, y, z) {
    const { ball } = this
    ball.body.setTranslation({ x, y, z }, true)
    ball.body.setLinvel({ x: 0, y: 0, z: 0 }, true)
    ball.body.setAngvel({ x: 0, y: 0, z: 0 }, true)
    Object.assign(ball, { x, y, z, vx: 0, vy: 0, vz: 0 })
    Object.assign(ball.previous, { x, y, z })
    this.stuck = { x, z, time: 0 }
  }

  updatePhase(dt) {
    if (this.phase === 'countdown') {
      this.phaseTime -= dt
      if (this.phaseTime <= 0) this.setPhase('playing')
    } else if (this.phase === 'goal') {
      this.phaseTime -= dt
      if (this.phaseTime <= 0) {
        this.kickingTeam = opponentOf(this.lastScorer)
        this.placeForKickoff()
        if (this.controlled && !this.isShared) this.setControlled(this.robots.find((r) => r.team === this.controlled.team && r.slot === 1))
        this.setPhase('countdown', MATCH.kickoffDelay)
      }
    } else if (this.phase === 'playing') {
      this.timeLeft = Math.max(0, this.timeLeft - dt)
      if (this.timeLeft === 0) this.setPhase('finished')
    }
  }

  // ---------- Langkah fisika ----------

  step(dt) {
    this.robots.forEach((robot) => {
      robot.previous.x = robot.x
      robot.previous.z = robot.z
      robot.previous.facing = robot.facing
    })
    Object.assign(this.ball.previous, { x: this.ball.x, y: this.ball.y, z: this.ball.z })

    this.updatePhase(dt)
    const playing = this.phase === 'playing'
    if (playing) this.updateDecisions(dt)

    for (const robot of this.robots) {
      if (!playing) Object.assign(robot.command, emptyCommand())
      this.updateRobot(robot, robot.command, dt)
    }
    if (playing) this.updateBallControl(dt)
    this.combat.step(dt)

    if (this.phase === 'goal') this.catchInNet(dt)

    const before = this.ball.body.linvel()
    this.world.timestep = dt
    this.world.step()
    this.readBodies()
    this.detectBounce(before, dt)

    if (playing) {
      this.checkGoal()
      this.checkStuckBall(dt)
    }
  }

  updateDecisions(dt) {
    this.chaserTimer -= dt
    if (this.chaserTimer <= 0) {
      this.chaserTimer = 0.15
      this.chasers.A = chooseChaser(this, 'A')
      this.chasers.B = chooseChaser(this, 'B')
    }
    this.receiverTime -= dt
    if (this.receiverTime <= 0) this.receiver = null

    this.updateAutoSwitch(dt)

    for (const robot of this.robots) {
      if (robot === this.controlled) {
        Object.assign(robot.command, this.playerCommand)
        // Aksi sekali tekan hanya berlaku untuk satu langkah.
        Object.assign(this.playerCommand, ONE_SHOT)
        continue
      }
      if (this.pilots.has(robot) && !this.pilots.isAway(robot, dt)) {
        this.pilots.drive(robot, dt)
        continue
      }
      const isTeammate = !this.isShared && this.controlled && robot.team === this.controlled.team
      const skill = DIFFICULTIES[isTeammate ? TEAMMATE_DIFFICULTY : this.difficulty]
      Object.assign(robot.command, ONE_SHOT)
      if (robot.offline > 0) continue
      robot.thinkIn -= dt
      if (robot.thinkIn <= 0 || !robot.plan) {
        robot.thinkIn = skill.thinkInterval * (0.85 + this.random() * 0.3)
        robot.plan = think(this, robot, skill, this.random)
        if (this.hasWeapons) {
          thinkCombat(this, robot, skill, this.random)
          thinkSkill(this, robot, skill, this.random, robot.command)
        }
      }
      followPlan(this, robot, robot.command)
      if (this.hasWeapons) followFight(this, robot, robot.command)
    }
  }

  updateRobot(robot, command, dt) {
    robot.stagger = Math.max(0, robot.stagger - dt)
    robot.recovery = Math.max(0, robot.recovery - dt)
    robot.tackleCooldown = Math.max(0, robot.tackleCooldown - dt)
    robot.ballCooldown = Math.max(0, robot.ballCooldown - dt)
    robot.saveCooldown = Math.max(0, robot.saveCooldown - dt)

    if (this.hasWeapons) this.combat.updateRobot(robot, command, dt)
    if (robot.offline > 0) command = emptyCommand()

    const free = !robot.action && robot.stagger <= 0 && robot.offline <= 0
    if (free && command.kick) this.beginAction(robot, 'kick', command.kick)
    else if (free && command.pass) this.beginAction(robot, 'pass', command.pass)
    else if (free && command.tackle && robot.tackleCooldown <= 0 && this.owner !== robot) {
      this.beginAction(robot, 'tackle', {})
      robot.tackleCooldown = ACTIONS.tackle.cooldown
    }
    if (robot.action) this.updateAction(robot, dt)

    updateLocomotion(robot, command, this.owner === robot, dt)
    robot.body.setLinvel({ x: robot.vx, y: 0, z: robot.vz }, true)
  }

  beginAction(robot, type, data) {
    robot.action = { type, time: 0, done: false, ...data }
  }

  updateAction(robot, dt) {
    const { action } = robot
    const config = ACTIONS[action.type]
    action.time += dt

    if (action.type === 'kick' && !action.done && action.time >= config.contact) {
      action.done = true
      if (this.canReachBall(robot, config.reach)) {
        const angle = action.angle ?? assistedShotAngle(robot)
        const velocity = shotVelocity(angle, clamp(action.power, 0, 1))
        if (robot.thunder > 0) {
          velocity.x = Math.sin(angle) * SKILLS.petir.speed
          velocity.y = 2.4
          velocity.z = Math.cos(angle) * SKILLS.petir.speed
        }
        this.strike(robot, velocity, 'kick')
        if (robot.thunder > 0) this.combat.chargeBall(robot)
      }
    }
    if (action.type === 'pass' && !action.done && action.time >= config.contact) {
      action.done = true
      const target = action.target ?? choosePassTarget(robot, this.robots)
      if (target && this.canReachBall(robot, config.reach)) {
        this.strike(robot, passVelocity(this.ball, target, this.drag), 'pass')
        this.setReceiver(target, 2)
        this.combat.gainEnergy(robot, ENERGY.pass)
        // Pemain langsung mengendalikan penerima, supaya bola tidak menganggur.
        if (robot === this.controlled && !this.isShared) this.setControlled(target)
      }
    }
    if (action.type === 'tackle' && !action.done) {
      if (action.time > config.activeTo) {
        action.done = true
        robot.recovery = config.missRecovery
      } else if (action.time >= config.activeFrom) {
        this.tryTackle(robot)
      }
    }
    if (action.time >= config.duration) robot.action = null
  }

  setReceiver(robot, time) {
    this.receiver = robot
    this.receiverTime = time
  }

  canReachBall(robot, reach) {
    const { ball } = this
    return ball.y < BALL.control.maxHeight + 0.3 && distance(robot, ball) < reach
  }

  strike(robot, velocity, kind) {
    const { ball } = this
    this.owner = null
    this.receiver = null
    if (ball.charged > 0) this.combat.endCharge()
    robot.ballCooldown = 0.35
    ball.body.setLinvel(velocity, true)
    this.roll(velocity)
    Object.assign(ball, { vx: velocity.x, vy: velocity.y, vz: velocity.z })
    this.onEvent({ type: 'strike', kind, robot, speed: Math.hypot(velocity.x, velocity.y, velocity.z) })
  }

  roll({ x, z }) {
    this.ball.body.setAngvel({ x: z / BALL.radius, y: 0, z: -x / BALL.radius }, true)
  }

  tryTackle(robot) {
    const { ball, owner } = this
    const { reach, knockSpeed } = ACTIONS.tackle
    if (!this.canReachBall(robot, reach) || (owner && owner.team === robot.team)) return
    if (owner?.shield > 0 || ball.charged > 0) return
    if (Math.abs(angleDelta(robot.facing, angleTo(robot, ball))) > 1) return

    robot.action.done = true
    if (owner) {
      owner.stagger = ACTIONS.stagger.duration
      owner.ballCooldown = 0.6
      owner.action = null
      owner.charge = 0
    }
    this.strike(robot, { x: Math.sin(robot.facing) * knockSpeed, y: 0.3, z: Math.cos(robot.facing) * knockSpeed }, 'tackle')
    robot.ballCooldown = 0.08
    this.combat.gainEnergy(robot, ENERGY.tackle)
    this.onEvent({ type: 'tackle', robot, victim: owner })
  }

  // ---------- Penguasaan bola ----------

  updateBallControl(dt) {
    const { ball } = this
    if (ball.charged > 0) return
    this.updateSaves()

    if (this.owner) {
      const { owner } = this
      const lost =
        distance(owner, ball) > BALL.control.loseDistance || ball.y > BALL.control.maxHeight || owner.stagger > 0 || owner.offline > 0
      if (lost) this.owner = null
      else if (this.isContested(dt)) this.owner = this.contestant
    }
    if (!this.owner) this.owner = this.findNewOwner()
    if (!this.owner) return

    if (this.owner === this.receiver) this.receiver = null
    if (this.owner.team !== this.receiver?.team) this.receiver = null
    const velocity = dribbleVelocity(this.owner, ball, dt)
    ball.body.setLinvel(velocity, true)
    this.roll(velocity)
  }

  /** Lawan yang terus lebih dekat ke bola akan merebutnya tanpa tackling. */
  isContested(dt) {
    const { owner, ball } = this
    const ownerGap = distance(owner, ball)
    const rival = this.robots.find(
      (robot) =>
        robot.team !== owner.team && robot.stagger <= 0 && robot.offline <= 0 && robot.ballCooldown <= 0 && distance(robot, ball) < Math.min(0.6, ownerGap - 0.05),
    )
    this.contest = rival ? this.contest + dt : 0
    this.contestant = rival
    if (this.contest < BALL.control.contestTime) return false
    this.contest = 0
    owner.ballCooldown = 0.35
    return true
  }

  findNewOwner() {
    const { ball } = this
    const { reach, maxHeight, maxCatchSpeed, maxPassCatchSpeed } = BALL.control
    if (ball.y > maxHeight) return null
    let best = null
    let bestGap = reach
    for (const robot of this.robots) {
      if (robot.stagger > 0 || robot.offline > 0 || robot.ballCooldown > 0) continue
      const gap = distance(robot, ball)
      if (gap >= bestGap) continue
      if (gap > 0.6 && Math.abs(angleDelta(robot.facing, angleTo(robot, ball))) > 1.9) continue
      const relativeSpeed = Math.hypot(ball.vx - robot.vx, ball.vz - robot.vz)
      const limit = robot === this.receiver || robot.role === 'keeper' ? maxPassCatchSpeed : maxCatchSpeed
      if (relativeSpeed > limit) continue
      best = robot
      bestGap = gap
    }
    this.contest = 0
    return best
  }

  /** Kiper menangkap bola pelan dan menepis bola kencang. */
  updateSaves() {
    const { ball } = this
    const { reach, maxHeight, minBallSpeed, catchSpeed, cooldown } = ACTIONS.save
    if (this.owner || ball.y > maxHeight) return
    for (const robot of this.robots) {
      if (robot.role !== 'keeper' || robot.saveCooldown > 0 || robot.stagger > 0 || robot.offline > 0) continue
      const towardGoal = -ball.vx * robot.direction
      const speed = Math.hypot(ball.vx, ball.vz)
      if (towardGoal < 2 || speed < minBallSpeed || distance(robot, ball) > reach) continue

      const localSide = Math.sin(angleDelta(robot.facing, angleTo(robot, ball)))
      robot.action = { type: 'save', time: 0, done: true, side: Math.sign(localSide) || 1, height: ball.y }
      robot.saveCooldown = cooldown
      if (speed < catchSpeed) {
        this.strike(robot, { x: robot.vx, y: -1, z: robot.vz }, 'save')
        robot.ballCooldown = 0
        this.owner = robot
      } else {
        const push = speed * 0.3
        const away = ball.z >= robot.z ? 1 : -1
        this.strike(robot, { x: robot.direction * push, y: 1, z: away * (push * 0.6 + this.random() * 2) }, 'save')
        robot.ballCooldown = 0.2
      }
      this.combat.gainEnergy(robot, ENERGY.save)
      this.onEvent({ type: 'save', robot, speed })
      return
    }
  }

  // ---------- Pemeriksaan setelah langkah fisika ----------

  /** Jaring menahan bola, supaya bola tidak memantul keluar gawang setelah gol. */
  catchInNet(dt) {
    const { ball } = this
    if (Math.abs(ball.x) < FIELD.halfLength) return
    const hold = Math.exp(-5 * dt)
    ball.body.setLinvel({ x: ball.vx * hold, y: ball.vy, z: ball.vz * hold }, true)
  }

  /** Perubahan kecepatan mendadak berarti benturan. Dipakai untuk suara dan efek. */
  detectBounce(before, dt) {
    const { ball } = this
    this.bounceCooldown -= dt
    if (this.owner || this.bounceCooldown > 0) return
    const impact = Math.hypot(ball.vx - before.x, ball.vy - before.y, ball.vz - before.z)
    if (impact < MIN_BOUNCE) return
    this.bounceCooldown = BOUNCE_COOLDOWN
    this.onEvent({ type: 'bounce', surface: this.surfaceAtBall(), speed: impact })
  }

  surfaceAtBall() {
    const { ball } = this
    const touch = BALL.radius + 0.08
    const endGap = FIELD.halfLength - Math.abs(ball.x)
    const postZ = GOAL.width / 2 + GOAL.postRadius
    const barY = GOAL.height + GOAL.postRadius
    if (Math.abs(endGap) < touch + GOAL.postRadius) {
      const nearPost = Math.abs(Math.abs(ball.z) - postZ) < touch + GOAL.postRadius && ball.y < barY + touch
      const nearBar = Math.abs(ball.y - barY) < touch + GOAL.postRadius && Math.abs(ball.z) < postZ
      if (nearPost || nearBar) return 'post'
    }
    if (endGap < 0) return 'net'
    if (endGap < touch || FIELD.halfWidth - Math.abs(ball.z) < touch) return 'board'
    return ball.y < touch ? 'floor' : 'robot'
  }

  /** Opsional: saat bertahan, kendali pindah ke rekan yang jauh lebih dekat dengan bola. */
  updateAutoSwitch(dt) {
    this.autoSwitchTimer -= dt
    const { controlled, owner, ball } = this
    if (!this.autoSwitch || this.isShared || !controlled || this.autoSwitchTimer > 0 || owner?.team === controlled.team) return
    if (!owner || controlled.action || controlled.charge > 0) return
    const closest = this.robots
      .filter((robot) => robot.team === controlled.team && robot.role === 'field' && robot.offline <= 0)
      .sort((a, b) => distance(a, ball) - distance(b, ball))[0]
    if (!closest || closest === controlled || distance(controlled, ball) - distance(closest, ball) < 3) return
    this.autoSwitchTimer = 1.5
    this.setControlled(closest)
  }

  readBodies() {
    for (const robot of this.robots) {
      const position = robot.body.translation()
      const velocity = robot.body.linvel()
      robot.x = position.x
      robot.z = position.z
      robot.vx = velocity.x
      robot.vz = velocity.z
    }
    const { ball } = this
    const position = ball.body.translation()
    const velocity = ball.body.linvel()
    const speed = Math.hypot(velocity.x, velocity.y, velocity.z)
    if (speed > BALL.maxSpeed) {
      const scale = BALL.maxSpeed / speed
      ball.body.setLinvel({ x: velocity.x * scale, y: velocity.y * scale, z: velocity.z * scale }, true)
    }
    ball.x = position.x
    ball.y = position.y
    ball.z = position.z
    ball.vx = velocity.x
    ball.vy = velocity.y
    ball.vz = velocity.z
    ball.rotation = ball.body.rotation()
  }

  checkGoal() {
    const team = goalScoredBy(this.ball)
    if (!team) return
    this.score = { ...this.score, [team]: this.score[team] + 1 }
    this.lastScorer = team
    this.owner = null
    this.receiver = null
    this.onEvent({ type: 'goal', team })
    this.setPhase('goal', MATCH.goalPause)
  }

  checkStuckBall(dt) {
    const { ball, stuck } = this
    const contested = ['A', 'B'].every((team) => this.robots.some((r) => r.team === team && distance(r, ball) < 1.1))
    const moved = Math.hypot(ball.x - stuck.x, ball.z - stuck.z) > MATCH.stuckRadius
    if (moved || (this.owner && !contested)) {
      this.stuck = { x: ball.x, z: ball.z, time: 0 }
      return
    }
    stuck.time += dt
    if (stuck.time < MATCH.stuckTime) return

    const spot = this.findFreeSpot()
    this.owner = null
    this.receiver = null
    this.placeBall(spot.x, 1, spot.z)
    this.onEvent({ type: 'ballReset' })
  }

  findFreeSpot() {
    const { ball } = this
    let best = { x: 0, z: 0, score: Infinity }
    for (let x = -FIELD.halfLength + 3; x <= FIELD.halfLength - 3; x += 1.5) {
      for (let z = -FIELD.halfWidth + 2; z <= FIELD.halfWidth - 2; z += 1.5) {
        const spot = { x, z }
        const gap = Math.min(...this.robots.map((robot) => distance(robot, spot)))
        if (gap < 1.2) continue
        const score = distance(spot, ball)
        if (score < best.score) best = { x, z, score }
      }
    }
    return best
  }
}
