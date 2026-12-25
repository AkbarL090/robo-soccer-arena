import { ROBOT } from '../config/robot'
import { FIELD } from '../config/field'
import { ONLINE } from '../config/online'
import { PHYSICS } from '../config/physics'
import { angleDelta, clamp, distance, lerp } from '../match/math'
import { ONE_SHOT, emptyCommand } from '../match/simulation'
import { updateLocomotion } from '../robot/locomotion'
import { decodeSnapshot, encodeInput, unpackEvent } from './codec'
import { PeerLink } from './PeerLink'

const HISTORY = 240
const SNAP_DISTANCE = 1.6
const TELEPORT = 2.5
const MAX_AHEAD = 40
// Kejadian milik sendiri ditampilkan segera, tanpa menunggu jeda tampilan.
const OWN_EVENTS = ['fire', 'skill', 'weapon', 'strike', 'hit', 'thunder', 'knockout']
const STATUS = [
  'exhausted', 'stamina', 'battery', 'energy', 'stagger', 'recovery', 'offline', 'shield', 'thunder', 'dash', 'reload', 'fireIn',
  'aimTime', 'aimFacing', 'weapon',
]

/**
 * Menampilkan pertandingan yang dijalankan host. Robot lain digambar sedikit tertinggal supaya mulus,
 * sedangkan robot sendiri diperkirakan langsung supaya terasa responsif, lalu dikoreksi pelan-pelan.
 */
export class ClientSession {
  isPlaying = false
  buffer = []
  events = []
  history = []
  offset = null
  delay = ONLINE.delay.p2p
  tick = 0
  sinceSend = 0
  attach = 0
  accumulator = 0

  constructor({ game, room, onStart, onLobby, onNames, onKicked, onChange, clock = () => performance.now() / 1000 }) {
    Object.assign(this, { game, room, onStart, onLobby, onNames, onKicked, onChange, clock })
    this.link = new PeerLink({
      room,
      uid: room.uid,
      isHost: false,
      onSure: (message) => this.receive(message),
      onFast: (bytes) => this.receiveSnapshot(bytes),
      onReady: () => onChange(),
    })
  }

  get sim() {
    return this.game.sim
  }

  get latest() {
    return this.buffer[this.buffer.length - 1]
  }

  get baseDelay() {
    return ONLINE.delay[this.link.kind] ?? ONLINE.delay.relay
  }

  linkKind(uid) {
    return uid === this.room.uid ? this.link.kind : 'host'
  }

  // ---------- Data dari host ----------

  receive(message) {
    if (message.t === 'start') this.begin(message)
    else if (message.t === 'lobby') {
      this.isPlaying = false
      this.onLobby()
    } else if (message.t === 'kick') this.onKicked()
    else if (message.t === 'names') this.onNames(message.names, message.looks)
    else if (message.t === 'event' && this.isPlaying) this.events.push(message)
  }

  begin(message) {
    Object.assign(this, { buffer: [], events: [], history: [], attach: 0, accumulator: 0, delay: this.baseDelay })
    this.onStart(message)
    this.isPlaying = true
  }

  receiveSnapshot(bytes) {
    if (!this.isPlaying) return
    const snapshot = decodeSnapshot(bytes)
    if (snapshot.robots.length !== this.sim.robots.length) return
    if (this.latest && snapshot.time <= this.latest.time) return
    const sample = snapshot.time - this.clock()
    if (this.offset === null || Math.abs(sample - this.offset) > 1) this.offset = sample
    // Mengikuti kiriman tercepat, karena itulah perkiraan waktu host yang paling tepat.
    else this.offset += (sample - this.offset) * (sample > this.offset ? 0.3 : 0.01)
    this.buffer.push(snapshot)
    if (this.buffer.length > 40) this.buffer.shift()
    this.reconcile(snapshot)
  }

  /** Membandingkan posisi dari host dengan perkiraan pada input yang sama. */
  reconcile(snapshot) {
    const me = this.sim.controlled
    if (!me) return
    const truth = snapshot.robots[this.sim.robots.indexOf(me)]
    for (const key of STATUS) if (key !== 'weapon') me[key] = truth[key]
    me.weapon = truth.weapon
    me.ammo[truth.weapon] = truth.ammoLeft
    me.action = truth.action

    const newest = this.history[this.history.length - 1]
    // Saat jeda jaringan sangat kecil, host bisa mendahului langkah terakhir di sini.
    const ahead = newest ? truth.ack - newest.tick : 0
    const past = ahead > 0 && ahead < MAX_AHEAD ? newest : this.history.find(({ tick }) => tick === truth.ack)
    const early = Math.max(0, ahead) * PHYSICS.timeStep
    const error = past && { x: truth.x - truth.vx * early - past.x, z: truth.z - truth.vz * early - past.z }
    if (!past || Math.hypot(error.x, error.z) > SNAP_DISTANCE) {
      // Belum ada pembanding (baru mulai), atau host memindahkan robot, misalnya saat kickoff.
      if (past || distance(truth, me) > SNAP_DISTANCE) this.jumpTo(truth, past ?? me)
      return
    }
    // Terjangan dan dash digerakkan host, jadi koreksinya lebih kuat.
    const driven = truth.dash > 0 || truth.stagger > 0 || truth.action?.type === 'tackle'
    const gain = driven ? 0.4 : 0.14
    const shift = {
      x: error.x * gain,
      z: error.z * gain,
      vx: (truth.vx - past.vx) * (driven ? 0.7 : 0.25),
      vz: (truth.vz - past.vz) * (driven ? 0.7 : 0.25),
      facing: angleDelta(past.facing, truth.facing) * gain,
    }
    for (const state of [me, ...this.history]) for (const key of Object.keys(shift)) state[key] += shift[key]
  }

  jumpTo(truth, from) {
    const shift = { x: truth.x - from.x, z: truth.z - from.z, facing: angleDelta(from.facing, truth.facing) }
    for (const state of [this.sim.controlled, ...this.history]) {
      for (const key of Object.keys(shift)) state[key] += shift[key]
      Object.assign(state, { vx: truth.vx, vz: truth.vz })
    }
  }

  // ---------- Setiap frame ----------

  frame(elapsed) {
    if (!this.latest) return
    this.accumulator += elapsed
    while (this.accumulator >= PHYSICS.timeStep) {
      this.accumulator -= PHYSICS.timeStep
      this.predict(PHYSICS.timeStep)
    }
    const starved = this.offset + this.clock() - this.delay > this.latest.time
    this.delay = starved ? Math.min(ONLINE.maxDelay, this.delay + elapsed * 0.25) : Math.max(this.baseDelay, this.delay - elapsed * 0.01)
    const time = this.offset + this.clock() - this.delay
    this.show(time, elapsed)
    this.playEvents(time)
  }

  predict(dt) {
    const { sim, game } = this
    const me = sim.controlled
    if (!me) return
    const command = sim.playerCommand
    if (sim.phase === 'playing' && me.offline <= 0) game.readInput(dt)
    else Object.assign(command, emptyCommand())
    this.tick++
    this.sendActs(command)
    this.sinceSend += dt
    const gap = 1 / Math.min(30, ONLINE.rate[this.link.kind] * 1.5 || 30)
    if (this.sinceSend >= gap) {
      this.sinceSend %= gap
      this.link.sendFast(encodeInput(this.tick, command))
    }
    for (const timer of ['stagger', 'recovery', 'dash', 'aimTime', 'fireIn', 'shield', 'offline']) me[timer] = Math.max(0, me[timer] - dt)
    if (me.action) me.action.time += dt

    updateLocomotion(me, command, sim.owner === me, dt)
    me.x += me.vx * dt
    me.z += me.vz * dt
    this.keepApart(me)
    this.history.push({ tick: this.tick, x: me.x, z: me.z, vx: me.vx, vz: me.vz, facing: me.facing })
    if (this.history.length > HISTORY) this.history.shift()
    Object.assign(command, ONE_SHOT)
  }

  sendActs({ kick, pass, tackle, skill, dash, weapon }) {
    if (!(kick || pass || tackle || skill || dash || weapon)) return
    this.link.send({ t: 'act', act: { kick, pass: Boolean(pass), tackle, skill, dash, weapon } })
  }

  sendEmote(id) {
    this.link.send({ t: 'emote', id })
  }

  keepApart(me) {
    const { radius } = ROBOT
    me.x = clamp(me.x, -FIELD.halfLength + radius, FIELD.halfLength - radius)
    me.z = clamp(me.z, -FIELD.halfWidth + radius, FIELD.halfWidth - radius)
    for (const other of this.sim.robots) {
      const gap = distance(me, other)
      if (other === me || gap >= radius * 2 || gap < 0.01) continue
      const push = (radius * 2 - gap) / gap
      me.x += (me.x - other.x) * push
      me.z += (me.z - other.z) * push
    }
  }

  /** Mengisi sim dengan keadaan di antara dua kiriman host. */
  show(time, elapsed) {
    const { sim, buffer, latest } = this
    while (buffer.length > 2 && buffer[1].time <= time) buffer.shift()
    const from = buffer[0]
    const to = buffer[1] ?? from
    const t = to === from ? 0 : clamp((time - from.time) / (to.time - from.time), 0, 1)
    const since = clamp(time - from.time, 0, 0.3)
    const me = sim.controlled

    sim.robots.forEach((robot, index) => {
      if (robot !== me) this.showRobot(robot, from.robots[index], to.robots[index], t, since)
      Object.assign(robot.previous, { x: robot.x, z: robot.z, facing: robot.facing })
    })
    const current = t < 0.5 ? from : to
    sim.owner = sim.robots[latest.owner] === me ? me : (sim.robots[current.owner] ?? null)
    if (sim.owner === me && sim.robots[latest.owner] !== me) sim.owner = null
    sim.timeLeft = latest.timeLeft
    sim.phaseTime = Math.max(0, latest.phaseTime)
    this.showBall(from.ball, to.ball, t, elapsed)
    sim.combat.projectiles = from.shots.map((shot) => {
      const owner = sim.robots[shot.robot]
      return { ...shot, robot: owner, team: owner?.team ?? 'A', x: shot.x + shot.vx * since, y: shot.y + shot.vy * since, z: shot.z + shot.vz * since }
    })
  }

  showRobot(robot, a, b, t, since) {
    const mix = distance(a, b) > TELEPORT ? Math.round(t) : t
    robot.x = lerp(a.x, b.x, mix)
    robot.z = lerp(a.z, b.z, mix)
    robot.vx = lerp(a.vx, b.vx, mix)
    robot.vz = lerp(a.vz, b.vz, mix)
    robot.facing = a.facing + angleDelta(a.facing, b.facing) * mix
    for (const key of STATUS) robot[key] = a[key]
    robot.ammo[a.weapon] = a.ammoLeft
    robot.sprinting = a.sprinting
    robot.action = a.action && { ...a.action, time: a.action.time + since }
  }

  /** Bola yang sedang digiring sendiri menempel pada robot yang diperkirakan, bukan yang tertinggal. */
  showBall(a, b, t, elapsed) {
    const { sim, latest } = this
    const { ball } = sim
    const me = sim.controlled
    const mix = Math.hypot(a.x - b.x, a.z - b.z) > TELEPORT * 1.6 ? Math.round(t) : t
    const owned = me && sim.robots[latest.owner] === me
    this.attach = clamp(this.attach + (owned ? elapsed : -elapsed) * 9, 0, 1)
    for (const axis of ['x', 'y', 'z']) {
      ball[axis] = lerp(a[axis], b[axis], mix)
      ball[`v${axis}`] = lerp(a[`v${axis}`], b[`v${axis}`], mix)
    }
    if (me && this.attach > 0) {
      const truth = latest.robots[sim.robots.indexOf(me)]
      const turn = angleDelta(truth.facing, me.facing)
      const dx = latest.ball.x - truth.x
      const dz = latest.ball.z - truth.z
      const blend = this.attach * this.attach * (3 - 2 * this.attach)
      ball.x = lerp(ball.x, me.x + dx * Math.cos(turn) + dz * Math.sin(turn), blend)
      ball.y = lerp(ball.y, latest.ball.y, blend)
      ball.z = lerp(ball.z, me.z - dx * Math.sin(turn) + dz * Math.cos(turn), blend)
    }
    ball.rotation = a.rotation
    ball.charged = a.charged
    ball.chargedBy = sim.robots[a.chargedBy] ?? null
    Object.assign(ball.previous, { x: ball.x, y: ball.y, z: ball.z })
  }

  playEvents(time) {
    const me = this.sim.controlled
    this.events = this.events.filter((message) => {
      const { event } = message
      const isOwn = OWN_EVENTS.includes(event.type) && (event.robot === me?.id || event.source === me?.id)
      if (!isOwn && message.at > time) return true
      this.game.playRemoteEvent(unpackEvent(event, this.sim))
      return false
    })
  }

  close() {
    this.isPlaying = false
    if (this.link.kind) this.link.send({ t: 'bye' })
    this.link.close()
  }
}
