import { BALL } from '../config/ball'
import { DEFAULT_SKIN, EMOTES, RARITIES } from '../config/cosmetics'
import { GACHA_SCENE as SCENE } from '../config/gachaScene'
import { ACTIONS } from '../config/robot'
import { clamp, lerp } from '../match/math'
import { advanceEmotes, startEmote } from '../robot/emotes'

const RANKS = Object.keys(RARITIES)
const GRAVITY = 9.8
const easeOut = (t) => 1 - (1 - t) ** 3
/** Melewati sasaran sedikit lalu kembali, supaya tutup peti terasa berat. */
const overshoot = (t) => 1 + 2.2 * (t - 1) ** 3 + 1.2 * (t - 1) ** 2

const createActor = ({ team, slot, role, direction, skin = DEFAULT_SKIN }, { x, z, facing }) => ({
  team, slot, role, direction, skin, x, z, facing,
  vx: 0, vz: 0, stagger: 0, offline: 0, shield: 0, aimTime: 0, charge: 0, battery: 100, action: null, emote: null,
  previous: { x, z, facing },
})

/**
 * Adegan gacha. `stage` berbentuk seperti simulasi, sehingga robot dan bola digambar komponen yang sama
 * dengan pertandingan. Hasil undian sudah pasti sebelum adegan dimulai.
 */
export class GachaScene {
  mode = 'siap'
  time = 0
  prize = null
  // Dibaca penggambar peti. rank = warna cahaya saat ini, naik selama peti berguncang.
  chest = { lid: 0, hop: 0, tilt: 0, squash: 0, glow: 0.25, rank: 0 }
  figure = { rise: 0, robot: null }

  constructor(robots, kickerId = 'A2') {
    this.stage = {
      isGacha: true,
      phase: 'gacha',
      score: { A: 0, B: 0 },
      controlled: null,
      owner: null,
      robots: robots.map((robot) => createActor(robot, robot)),
      ball: { vx: 0, vy: 0, vz: 0, charged: 0, rotation: { x: 0, y: 0, z: 0, w: 1 }, previous: {} },
      combat: { projectiles: [] },
      hasWeapons: false,
    }
    this.kicker = this.stage.robots[robots.findIndex(({ id }) => id === kickerId)]
    this.figure.robot = createActor(this.kicker, { x: 0, z: 0, facing: 0 })
    this.roll = 0
    this.reset(SCENE.runner.kick)
  }

  reset(x) {
    Object.assign(this.kicker, { x, z: SCENE.z + 0.12, facing: Math.PI / 2, vx: 0, action: null, emote: null })
    this.placeBall(SCENE.ball, BALL.radius, 0)
    Object.assign(this.stage.ball, { vx: 0, vy: 0 })
    Object.assign(this.chest, { lid: 0, hop: 0, tilt: 0, squash: 0, glow: 0.25, rank: 0 })
    this.figure.rise = 0
    this.done = new Set()
    this.syncPrevious()
  }

  /** isQuick: tarikan berikutnya langsung menendang, tanpa lari ancang-ancang. */
  open(prize, { isQuick = false } = {}) {
    const { runner } = SCENE
    const rank = RANKS.indexOf(prize.rarity)
    this.reset(isQuick ? runner.kick : runner.from)
    const run = isQuick ? 0.2 : (runner.kick - runner.from) / runner.speed
    const contact = run + ACTIONS.kick.contact
    const hit = contact + SCENE.flight
    const lid = hit + SCENE.calm + SCENE.shake * (rank + 1)
    this.at = { run, contact, hit, lid, end: lid + SCENE.rise }
    this.isQuick = isQuick
    Object.assign(this, { prize, rank, time: 0, mode: 'tendang' })
    const { robot } = this.figure
    robot.skin = prize.kind === 'skin' ? prize.id : this.kicker.skin
    robot.emote = null
  }

  /** Kembali menunggu tarikan berikutnya. */
  rest() {
    this.reset(SCENE.runner.kick)
    Object.assign(this, { mode: 'siap', time: 0, prize: null })
  }

  /** Melompat ke saat peti terbuka. */
  skip() {
    if (this.mode === 'tendang') this.time = Math.max(this.time, this.at.lid)
  }

  /** Mengembalikan kejadian yang baru terjadi: tendang, bentur, guncang, buka, selesai. */
  advance(dt) {
    const events = []
    if (this.mode === 'tendang') this.play(dt, events)
    else if (this.mode === 'hasil') this.show(dt)
    else this.chest.glow = 0.22 + Math.sin((this.time += dt) * 2.4) * 0.1
    advanceEmotes(this.stage.robots, dt)
    this.syncPrevious()
    return events
  }

  once(name, events, isDue) {
    if (!isDue || this.done.has(name)) return false
    this.done.add(name)
    events.push({ type: name.replace(/\d/, ''), rank: this.chest.rank })
    return true
  }

  play(dt, events) {
    this.time += dt
    const { time, at, kicker, chest } = this
    this.runUp(dt)
    if (time >= at.run && !this.done.has('ayun')) {
      this.done.add('ayun')
      kicker.action = { type: 'kick', time: time - at.run, power: 1 }
    }
    this.once('tendang', events, time >= at.contact)
    if (this.once('bentur', events, time >= at.hit)) Object.assign(this.stage.ball, { vx: -1.5, vy: 3.4 })
    this.moveBall(dt)
    this.shakeChest(events)
    if (this.once('buka', events, time >= at.lid)) this.cheer()
    const opened = clamp((time - at.lid) / SCENE.lidTime, 0, 1)
    chest.lid = opened && overshoot(opened)
    this.show(dt)
    this.figure.rise = easeOut(clamp((time - at.lid - 0.08) / (SCENE.rise - 0.08), 0, 1))
    if (time < at.end) return
    this.mode = 'hasil'
    events.push({ type: 'selesai', rank: this.rank })
  }

  runUp(dt) {
    const { kicker, at, time, isQuick } = this
    const { runner } = SCENE
    const isRunning = !isQuick && time < at.run
    kicker.x = isQuick ? runner.kick : lerp(runner.from, runner.kick, clamp(time / at.run, 0, 1))
    kicker.vx = isRunning ? runner.speed : 0
    if (kicker.action && (kicker.action.time += dt) > ACTIONS.kick.duration) kicker.action = null
  }

  moveBall(dt) {
    const { ball } = this.stage
    const { time, at } = this
    if (time < at.contact) return
    if (time < at.hit) {
      const t = (time - at.contact) / SCENE.flight
      const x = lerp(SCENE.ball, SCENE.chest.x - 0.55, t)
      const y = lerp(BALL.radius, 0.45, t) + Math.sin(t * Math.PI) * SCENE.flightLift * 0.35
      Object.assign(ball, { vx: (x - ball.x) / dt, vy: 0 })
      this.placeBall(x, y, x - ball.x)
      return
    }
    ball.vy -= GRAVITY * dt
    let y = ball.y + ball.vy * dt
    if (y < BALL.radius) {
      y = BALL.radius
      ball.vy = Math.abs(ball.vy) * 0.5
      ball.vx *= 0.7
      if (ball.vy < 0.4) ball.vy = 0
    }
    if (ball.vy === 0) ball.vx *= Math.exp(-1.6 * dt)
    this.placeBall(ball.x + ball.vx * dt, y, ball.vx * dt)
  }

  placeBall(x, y, travel) {
    const { ball } = this.stage
    this.roll -= travel / BALL.radius
    Object.assign(ball, { x, y, z: SCENE.z })
    ball.rotation = { x: 0, y: 0, z: Math.sin(this.roll / 2), w: Math.cos(this.roll / 2) }
  }

  /** Setiap guncangan bisa menaikkan warna cahaya, sampai kelangkaan hasilnya. */
  shakeChest(events) {
    const { chest, time, at, rank } = this
    const since = time - at.hit
    chest.squash = since > 0 ? Math.exp(-since * 9) * Math.cos(since * 34) * 0.16 : 0
    const start = at.hit + SCENE.calm
    if (time < start || time >= at.lid) {
      Object.assign(chest, { hop: 0, tilt: 0 })
      if (time >= at.lid) Object.assign(chest, { glow: 1, rank })
      return
    }
    const step = Math.floor((time - start) / SCENE.shake)
    const t = ((time - start) / SCENE.shake) % 1
    chest.rank = Math.min(step, rank)
    chest.hop = Math.sin(t * Math.PI) ** 2 * (0.09 + step * 0.045)
    chest.tilt = Math.sin(t * Math.PI * 4) * (1 - t) * (0.07 + step * 0.04)
    chest.glow = 0.4 + step * 0.12 + Math.sin(t * Math.PI) * 0.3
    this.once(`guncang${step}`, events, true)
  }

  cheer() {
    const { stage, kicker, rank } = this
    startEmote(kicker, rank > 1 ? 'otot' : 'tepuk')
    if (rank < 2) return
    for (const robot of stage.robots) if (robot !== kicker) startEmote(robot, 'tepuk')
  }

  /** Emote hadiah diulang terus selama hasilnya dilihat. */
  show(dt) {
    const { robot } = this.figure
    const { kind, id } = this.prize
    if (kind !== 'emote' || this.figure.rise < 0.6) return
    if (!robot.emote) startEmote(robot, id)
    robot.emote.time += dt
    if (robot.emote.time >= EMOTES[id].duration) robot.emote = null
  }

  syncPrevious() {
    const { robots, ball } = this.stage
    for (const robot of robots) Object.assign(robot.previous, { x: robot.x, z: robot.z, facing: robot.facing })
    Object.assign(ball.previous, { x: ball.x, y: ball.y, z: ball.z })
  }
}
