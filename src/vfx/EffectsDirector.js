import { Color } from 'three'
import { RARITIES } from '../config/cosmetics'
import { FIELD, GOAL } from '../config/field'
import { STADIUM } from '../config/stadium'
import { TEAMS } from '../config/teams'
import { WEAPONS } from '../config/weapons'
import { clamp, lerp } from '../match/math'
import { ParticlePool } from './ParticlePool'

const linear = (hex, boost = 1) => new Color(hex).multiplyScalar(boost).toArray()
const SPARK = { A: linear('#ff8a3d', 3), B: linear('#8fb8ff', 3) }
const HOT = [3.4, 2.6, 1.5]
const SHOT = { A: linear('#ffa24d', 3), B: linear('#6fb0ff', 3) }
const MAGNET = linear('#c08bff', 3)
const THUNDER = linear('#a8d4ff', 4)
const SMOKE = [0.09, 0.1, 0.11]
const DUST = linear('#9db08a', 0.7)
const GRASS = [linear('#3f7a34'), linear('#2c5a26')]
const CONFETTI = {
  A: [linear(TEAMS.A.accent), linear('#ffffff'), linear('#ffb27a')],
  B: [linear('#2f5fc0'), linear(TEAMS.B.accent), linear('#dfe9ff')],
}
const PULSES = 6
const GOAL_CELEBRATION = 5

const spread = (amount) => (Math.random() - 0.5) * 2 * amount
const pick = (list) => list[Math.floor(Math.random() * list.length)]

/** Menerjemahkan kejadian permainan menjadi efek. Komponen di folder ini hanya menggambarnya. */
export class EffectsDirector {
  sparks = new ParticlePool(420)
  confetti = new ParticlePool(320)
  pulses = Array.from({ length: PULSES }, () => ({ x: 0, z: 0, age: 1, life: 1, size: 1, color: '#fff' }))
  nets = { '-1': { x: 0, y: 1, push: 0, speed: 0 }, 1: { x: 0, y: 1, push: 0, speed: 0 } }
  trail = { heat: 0, team: 'A' }
  crowd = { A: 0, B: 0 }
  hooks = Array.from({ length: 4 }, () => ({ from: {}, to: {}, age: 1 }))
  nextHook = 0
  smokeIn = 0
  celebration = { team: 'A', time: 0 }
  time = 0
  shake = 0
  slowMotion = 0
  excitement = 0
  amount = 1
  nextPulse = 0
  turf = GRASS

  /** Butiran yang terlempar saat menendang mengikuti warna lapangan. */
  setTurf(colors) {
    this.turf = colors.map((color) => linear(color, 1.4))
  }

  setAmount(amount) {
    this.amount = amount
  }

  reset() {
    this.sparks.clear()
    this.confetti.clear()
    this.pulses.forEach((pulse) => Object.assign(pulse, { age: 1, life: 1 }))
    Object.assign(this, { shake: 0, slowMotion: 0, excitement: 0 })
    this.trail.heat = 0
    this.celebration.time = 0
    this.crowd.A = this.crowd.B = 0
  }

  // ---------- Kejadian ----------

  handleEvent(event, sim) {
    const { ball } = sim
    switch (event.type) {
      case 'strike':
        return this.onStrike(event, ball)
      case 'tackle':
        this.burst(ball, 26, 5, event.victim ? HOT : SPARK[event.robot.team])
        this.pulse(ball, 1.5, '#ffd9b8')
        return this.addShake(0.22, ball)
      case 'save':
        this.burst(ball, 18, 4, SPARK[event.robot.team])
        this.pulse(ball, 1.3, '#ffffff')
        return this.addShake(0.14, ball)
      case 'bounce':
        return this.onBounce(event, ball)
      case 'goal':
        return this.onGoal(event.team, ball)
      case 'phase':
        if (event.phase === 'countdown') this.trail.heat = 0
        if (event.phase === 'finished') this.onFinish(sim.score)
        return
      default:
        return this.onCombat(event)
    }
  }

  onCombat(event) {
    const { type, robot } = event
    if (type === 'fire') this.muzzle(event)
    else if (type === 'impact') this.burst(event, event.solid ? 7 : 12, 3.5, SHOT[event.team])
    else if (type === 'explode') {
      this.burst(event, 20 + event.radius * 10, 5 + event.radius, SHOT[event.team])
      this.pulse(event, event.radius, event.team === 'A' ? '#ff9a4d' : '#8fbaff')
      this.puff(event, 9)
      this.addShake(0.16)
    } else if (type === 'hook') {
      Object.assign(this.hooks[this.nextHook], { from: { ...event.from }, to: { ...event.to }, age: 0 })
      this.nextHook = (this.nextHook + 1) % this.hooks.length
      this.burst(event.to, event.caught ? 22 : 6, 4, MAGNET)
    } else if (type === 'knockout') {
      this.burst({ x: robot.x, y: 0.9, z: robot.z }, 34, 6, HOT)
      this.puff({ x: robot.x, y: 0.8, z: robot.z }, 8)
      this.pulse(robot, 1.7, '#ffffff')
      this.addShake(0.12)
    } else if (type === 'reboot') this.pulse(robot, 1.4, TEAMS[robot.team].accent)
    else if (type === 'blocked') this.burst({ x: robot.x, y: 1, z: robot.z }, 8, 4, SPARK[robot.team])
    else if (type === 'skill' && event.skill === 'dash') this.puff({ x: robot.x, y: 0.2, z: robot.z }, 7)
    else if (type === 'thunder') {
      this.burst({ x: robot.x, y: 0.3, z: robot.z }, 44, 9, THUNDER)
      this.pulse(robot, 3, '#bfe0ff')
      this.addShake(0.35)
    }
  }

  muzzle({ robot, weapon, from }) {
    const { kind, flash, damage, pellets = 1 } = WEAPONS[weapon]
    const color = kind === 'hook' ? MAGNET : SHOT[robot.team]
    const forward = { x: Math.sin(robot.aimFacing), z: Math.cos(robot.aimFacing) }
    // Nyala api di ujung laras, sedangkan peluru dihitung dari dekat badan.
    const place = { x: from.x + forward.x * flash, y: from.y, z: from.z + forward.z * flash }
    const power = clamp((damage * pellets) / 45, 0, 1)
    this.sparks.emit({ ...place, color, glow: 1, life: 0.06 + power * 0.03, size: 0.24 + power * 0.42 })
    if (power < 0.4) return
    this.puff(place, 2 + power * 3)
    // Semburan gas roket keluar dari belakang tabung.
    if (weapon === 'roket') this.puff({ x: robot.x - forward.x * 0.5, y: from.y, z: robot.z - forward.z * 0.5 }, 8)
  }

  puff({ x, y, z }, amount) {
    for (let i = 0; i < this.count(amount); i++) {
      this.sparks.emit({
        x: x + spread(0.3), y, z: z + spread(0.3), vx: spread(1.6), vy: 0.6 + Math.random() * 1.2, vz: spread(1.6),
        color: SMOKE, life: 0.7 + Math.random() * 0.5, size: 0.45, drag: 2,
      })
    }
  }

  onStrike({ kind, robot, speed }, ball) {
    if (kind !== 'kick' && kind !== 'pass') return
    this.trail.team = robot.team
    const power = clamp((speed - 8) / 12, 0, 1)
    const forward = { x: Math.sin(robot.facing), z: Math.cos(robot.facing) }
    for (let i = 0; i < this.count(5 + power * 14); i++) {
      this.sparks.emit({
        x: ball.x, y: 0.05, z: ball.z,
        vx: forward.x * (1 + power * 2.5) + spread(1.4), vy: 1.2 + Math.random() * 2.4, vz: forward.z * (1 + power * 2.5) + spread(1.4),
        color: pick(this.turf), life: 0.5 + Math.random() * 0.35, size: 0.05 + Math.random() * 0.04, gravity: -9, drag: 1,
      })
    }
    if (power < 0.35) return
    this.pulse(ball, 0.8 + power * 1.3, TEAMS[robot.team].accent)
    this.addShake(power * 0.12, ball)
  }

  onBounce({ surface, speed }, ball) {
    if (surface === 'net') {
      const net = this.nets[Math.sign(ball.x) || 1]
      Object.assign(net, { x: ball.z, y: ball.y, speed: net.speed + Math.min(speed, 16) * 0.55 })
    } else if (surface === 'post') {
      this.burst(ball, 30, 6, HOT)
      this.addShake(0.2, ball)
    } else if (surface === 'board' && speed > 7) this.burst(ball, 8, 3, HOT)
  }

  onGoal(team, ball) {
    this.slowMotion = 0.7
    this.shake = 0.5
    this.celebration = { team, time: GOAL_CELEBRATION }
    this.crowd[team] = 1
    const side = Math.sign(ball.x)
    this.burst(ball, 40, 6, SPARK[team])
    // Semburan dari kedua sisi gawang, lalu hujan pelan dari atap.
    for (const edge of [-1, 1]) {
      this.cannon(team, { x: side * (FIELD.halfLength - 0.2), z: edge * (GOAL.width / 2 + 1) }, -side, 45)
    }
    this.rain(team, 70)
    this.flashes(26)
  }

  onFinish({ A, B }) {
    if (A === B) return
    const team = A > B ? 'A' : 'B'
    this.celebration = { team, time: GOAL_CELEBRATION * 2 }
    this.crowd[team] = 1
    this.rain(team, 200)
    this.flashes(30)
  }

  /** Dipanggil saat telapak robot menyentuh lantai. */
  footstep({ x, z }, speed) {
    if (speed < 4.3) return
    for (let i = 0; i < this.count(2); i++) {
      this.sparks.emit({
        x: x + spread(0.12), y: 0.05, z: z + spread(0.12), vx: spread(0.5), vy: 0.5 + Math.random() * 0.5, vz: spread(0.5),
        color: DUST, life: 0.45, size: 0.2, drag: 2.5,
      })
    }
  }

  /** Hasil gacha dibuka: makin langka, makin ramai. */
  reveal(place, rarity) {
    if (!place) return
    const { color } = RARITIES[rarity]
    const level = Object.keys(RARITIES).indexOf(rarity)
    const { x, z } = place
    this.burst({ x, y: 0.7, z }, 14 + level * 16, 3 + level, linear(color, 3))
    this.pulse(place, 1.4 + level * 0.5, color)
    if (level < 2) return
    const colors = [linear(color), linear('#ffffff')]
    for (let i = 0; i < this.count(40 * level); i++) {
      this.confetti.emit({
        x: x + spread(1.6), y: 2.4 + Math.random() * 1.2, z: z + spread(0.8), vx: spread(0.6), vz: spread(0.6),
        color: pick(colors), life: 3 + Math.random(), size: 0.06 + Math.random() * 0.04, gravity: -1.6, drag: 1.2, delay: Math.random() * 0.5,
      })
    }
  }

  // ---------- Bentuk dasar ----------

  count(amount) {
    return Math.max(1, Math.round(amount * this.amount))
  }

  burst({ x, y, z }, amount, speed, color) {
    for (let i = 0; i < this.count(amount); i++) {
      const angle = Math.random() * Math.PI * 2
      const rise = Math.random()
      const pace = speed * (0.35 + Math.random() * 0.65)
      this.sparks.emit({
        x, y: Math.max(y, 0.1), z,
        vx: Math.cos(angle) * pace, vy: rise * speed * 0.7, vz: Math.sin(angle) * pace,
        color, glow: 1, life: 0.25 + Math.random() * 0.35, size: 0.06 + Math.random() * 0.06, gravity: -8, drag: 2.2,
      })
    }
  }

  pulse({ x, z }, size, color) {
    Object.assign(this.pulses[this.nextPulse], { x, z, age: 0, life: 0.4, size, color })
    this.nextPulse = (this.nextPulse + 1) % PULSES
  }

  cannon(team, { x, z }, direction, amount) {
    for (let i = 0; i < this.count(amount); i++) {
      this.confetti.emit({
        x, y: 0.4, z, vx: direction * (2 + Math.random() * 7), vy: 6 + Math.random() * 6, vz: spread(3.5),
        color: pick(CONFETTI[team]), life: 3 + Math.random() * 1.6, size: 0.13 + Math.random() * 0.07, gravity: -3.4, drag: 1.1,
      })
    }
  }

  rain(team, amount) {
    for (let i = 0; i < this.count(amount); i++) {
      this.confetti.emit({
        x: spread(FIELD.halfLength), y: 9 + Math.random() * 3, z: spread(FIELD.halfWidth), vx: spread(0.8), vz: spread(0.8),
        color: pick(CONFETTI[team]), life: 6 + Math.random() * 2, size: 0.15 + Math.random() * 0.07, gravity: -1.6, drag: 1,
        delay: Math.random() * 1.6,
      })
    }
  }

  /** Kilat kamera penonton di tribun. */
  flashes(amount) {
    const { stands } = STADIUM
    for (let i = 0; i < this.count(amount); i++) {
      const row = Math.random() * stands.rows
      const out = row * stands.rowDepth
      const y = stands.frontHeight + row * stands.rowRise + 1
      const side = Math.random() > 0.5 ? 1 : -1
      const onLongSide = Math.random() < 0.6
      this.sparks.emit({
        x: onLongSide ? spread(stands.innerX) : side * (stands.innerX + out),
        y,
        z: onLongSide ? side * (stands.innerZ + out) : spread(stands.innerZ),
        color: [4, 4.2, 4.6], glow: 1, life: 0.16, size: 1.1, delay: Math.random() * 2.6,
      })
    }
  }

  addShake(amount) {
    this.shake = Math.min(0.6, this.shake + amount)
  }

  // ---------- Pembaruan per frame ----------

  /** Gerak lambat sesaat setelah gol, dihitung dengan waktu nyata. */
  consumeTimeScale(elapsed) {
    if (this.slowMotion <= 0) return 1
    this.slowMotion -= elapsed
    return 0.3
  }

  update(dt, stage) {
    this.time += dt
    this.sparks.time = this.confetti.time = this.time
    this.shake *= Math.exp(-6 * dt)
    this.pulses.forEach((pulse) => {
      pulse.age += dt
    })
    this.celebration.time = Math.max(0, this.celebration.time - dt)

    // Jaring berperilaku seperti pegas teredam.
    for (const net of Object.values(this.nets)) {
      net.speed += (-90 * net.push - 7 * net.speed) * dt
      net.push = clamp(net.push + net.speed * dt, -0.25, 0.6)
    }

    this.hooks.forEach((hook) => {
      hook.age += dt / 0.28
    })
    this.updateAuras(stage, dt)

    const { ball } = stage
    if (!stage.isReplay) {
      const speed = Math.hypot(ball.vx, ball.vy, ball.vz)
      const heat = clamp((speed - 8) / 9, 0, 1)
      this.trail.heat = Math.max(heat, this.trail.heat * Math.exp(-7 * dt))
      this.updateCrowd(stage, dt)
    }
  }

  /** Asap dari robot yang mati, dan kilat di sekitar bola petir. */
  updateAuras({ robots, ball }, dt) {
    this.smokeIn -= dt
    if (this.smokeIn > 0 || dt === 0) return
    this.smokeIn = 0.09
    for (const robot of robots) {
      if (robot.offline <= 0) continue
      this.sparks.emit({
        x: robot.x + spread(0.15), y: 1, z: robot.z + spread(0.15), vy: 0.9, vx: spread(0.2), vz: spread(0.2),
        color: SMOKE, life: 0.9, size: 0.26, drag: 0.6,
      })
      if (Math.random() < 0.35) this.burst({ x: robot.x, y: 0.9, z: robot.z }, 3, 2.5, HOT)
    }
    if (ball.charged > 0) this.burst(ball, 12, 5, THUNDER)
  }

  /** Penonton makin ramai saat bola mendekati gawang lawan timnya. */
  updateCrowd(sim, dt) {
    const active = sim.phase === 'playing'
    const danger = active ? clamp((Math.abs(sim.ball.x) - 6) / 8, 0, 1) : 0
    const attacker = sim.ball.x > 0 ? 'A' : 'B'
    for (const team of ['A', 'B']) {
      const target = (active ? 0.12 : 0.05) + (team === attacker ? danger * 0.4 : 0)
      const celebrating = this.celebration.time > 0 && this.celebration.team === team
      this.crowd[team] = lerp(this.crowd[team], celebrating ? 1 : target, 1 - Math.exp(-(celebrating ? 5 : 1.3) * dt))
    }
    this.excitement = Math.max(this.crowd.A, this.crowd.B)
  }
}
