import { isEmote, packLook, readLook } from '../collection/Collection'
import { DEFAULT_FINISH, DEFAULT_SKIN } from '../config/cosmetics'
import { ONLINE } from '../config/online'
import { PHYSICS } from '../config/physics'
import { clamp } from '../match/math'
import { decodeInput, encodeSnapshot, packEvent } from './codec'
import { PeerLink } from './PeerLink'
import { assignSeats } from './seats'

// Kejadian yang hanya berlaku di layar host.
const LOCAL_EVENTS = ['control']

/** Menjalankan pertandingan untuk semua orang: menerima input dan mengirim keadaan terbaru. */
export class HostSession {
  links = new Map()
  seats = new Map()
  absences = new Map()
  kicked = new Set()
  players = []
  time = 0
  sinceSend = { p2p: 0, relay: 0 }
  isPlaying = false

  constructor({ game, room, onChange }) {
    this.game = game
    this.room = room
    this.onChange = onChange
  }

  get sim() {
    return this.game.sim
  }

  // ---------- Pemain ----------

  setPlayers(all) {
    all.filter(({ uid }) => this.kicked.has(uid)).forEach(({ uid }) => this.room.kick(uid).catch(() => {}))
    const players = all.filter(({ uid }) => !this.kicked.has(uid))
    this.players = players
    const present = new Set(players.map(({ uid }) => uid))
    for (const { uid } of players) if (uid !== this.room.uid && !this.links.has(uid)) this.addLink(uid)
    for (const uid of this.links.keys()) this.watchAbsence(uid, present.has(uid))
    if (this.isPlaying) this.fillSeats()
    this.onChange()
  }

  /** Koneksi yang putus sebentar tidak langsung membuat pemain kehilangan robotnya. */
  watchAbsence(uid, isPresent) {
    clearTimeout(this.absences.get(uid))
    this.absences.delete(uid)
    if (!isPresent) this.absences.set(uid, setTimeout(() => this.dropLink(uid), ONLINE.hostGrace))
  }

  kick(uid) {
    this.kicked.add(uid)
    this.links.get(uid)?.send({ t: 'kick' })
    // Beri waktu agar pesannya sampai sebelum sambungan ditutup.
    setTimeout(() => {
      this.dropLink(uid)
      this.room.kick(uid).catch(() => {})
    }, 400)
  }

  addLink(uid) {
    const link = new PeerLink({
      room: this.room,
      uid,
      isHost: true,
      onSure: (message) => this.receive(uid, message),
      onFast: (bytes) => this.receiveInput(uid, bytes),
      onReady: () => {
        if (this.isPlaying) this.sendStart(uid)
        this.onChange()
      },
    })
    this.links.set(uid, link)
  }

  /** Robot milik pemain yang keluar langsung dilanjutkan AI. */
  dropLink(uid) {
    if (!this.links.has(uid)) return
    clearTimeout(this.absences.get(uid))
    this.absences.delete(uid)
    this.links.get(uid).close()
    this.links.delete(uid)
    const robot = this.robotOf(uid)
    this.seats.delete(uid)
    if (!robot) return
    this.sim.pilots.remove(robot)
    this.undress(robot)
    this.sim.equip(robot, robot.homeWeapon)
    this.sendNames()
  }

  robotOf(uid) {
    return this.seats.has(uid) ? this.sim.robotById(this.seats.get(uid)) : null
  }

  undress(robot) {
    Object.assign(robot, { playerName: null, skin: DEFAULT_SKIN, finish: DEFAULT_FINISH })
  }

  // ---------- Pertandingan ----------

  begin() {
    this.seats.clear()
    this.sim.robots.forEach((robot) => this.undress(robot))
    this.isPlaying = true
    this.fillSeats()
  }

  end() {
    this.isPlaying = false
    this.broadcast({ t: 'lobby' })
  }

  /** Memberi robot kosong kepada setiap orang yang belum punya, di tim pilihannya jika masih ada. */
  fillSeats() {
    const { sim } = this
    const next = assignSeats(this.players, sim.robots.length / 2, this.seats)
    const added = [...next.keys()].filter((uid) => !this.seats.has(uid))
    this.seats = next
    for (const uid of added) {
      const robot = this.robotOf(uid)
      const { name, look } = this.players.find((player) => player.uid === uid)
      const { skin, weapon, finish } = readLook(look)
      Object.assign(robot, { playerName: name, skin, finish })
      sim.equip(robot, weapon)
      if (uid !== this.room.uid) sim.pilots.add(robot)
    }
    if (!added.length) return
    this.sendNames()
    // Orang yang baru masuk di tengah laga perlu keadaan lengkap.
    for (const uid of added) if (this.links.get(uid)?.kind) this.sendStart(uid)
  }

  get names() {
    return Object.fromEntries(this.players.filter(({ uid }) => this.seats.has(uid)).map(({ uid, name }) => [this.seats.get(uid), name]))
  }

  get looks() {
    return Object.fromEntries([...this.seats].map(([, seat]) => [seat, packLook(this.sim.robotById(seat))]))
  }

  sendStart(uid) {
    if (!this.seats.has(uid)) return
    const { sim } = this
    this.links.get(uid).send({
      t: 'start', settings: this.room.settings, seat: this.seats.get(uid), names: this.names,
      looks: this.looks, ball: this.game.store.get().ballSkin, phase: sim.phase, score: sim.score, lastScorer: sim.lastScorer,
    })
  }

  sendNames() {
    this.broadcast({ t: 'names', names: this.names, looks: this.looks })
  }

  broadcast(message) {
    for (const link of this.links.values()) link.send(message)
  }

  handleEvent(event) {
    if (!this.isPlaying || !this.links.size || LOCAL_EVENTS.includes(event.type) || event.phase === 'menu') return
    const packed = packEvent(event)
    if (event.type === 'goal') packed.score = this.sim.score
    this.broadcast({ t: 'event', at: Math.round(this.time * 1000) / 1000, event: packed })
  }

  afterSteps(elapsed) {
    this.time += elapsed
    let bytes = null
    for (const kind of ['p2p', 'relay']) {
      this.sinceSend[kind] += elapsed
      const gap = 1 / ONLINE.rate[kind]
      if (this.sinceSend[kind] < gap) continue
      this.sinceSend[kind] %= gap
      for (const link of this.links.values()) {
        if (link.kind !== kind) continue
        bytes ??= encodeSnapshot(this.sim, this.time, PHYSICS.timeStep)
        link.sendFast(bytes)
      }
    }
  }

  // ---------- Data dari pemain ----------

  receiveInput(uid, bytes) {
    const robot = this.isPlaying && this.robotOf(uid)
    if (!robot) return
    const { tick, held } = decodeInput(bytes)
    this.sim.pilots.setHeld(robot, tick, held)
  }

  /** Isi pesan diperiksa ulang, karena datang dari perangkat orang lain. */
  receive(uid, message) {
    if (message.t === 'bye') {
      this.dropLink(uid)
      this.setPlayers(this.players.filter((player) => player.uid !== uid))
      return
    }
    const robot = this.isPlaying && this.robotOf(uid)
    if (!robot) return
    if (message.t === 'emote') this.playEmote(robot, message.id)
    if (message.t !== 'act') return
    const { kick, pass, tackle, skill, dash } = message.act ?? {}
    this.sim.pilots.act(robot, {
      kick: kick ? { power: clamp(Number(kick.power) || 0, 0, 1) } : null,
      pass: Boolean(pass),
      tackle: Boolean(tackle),
      skill: Boolean(skill),
      dash: Boolean(dash),
    })
  }

  playEmote(robot, id) {
    if (!isEmote(id) || this.time < (robot.nextEmote ?? 0)) return
    robot.nextEmote = this.time + 0.4
    this.game.handleEvent({ type: 'emote', robot, id })
  }

  linkKind(uid) {
    return uid === this.room.uid ? 'host' : (this.links.get(uid)?.kind ?? null)
  }

  close() {
    this.absences.forEach((timer) => clearTimeout(timer))
    this.links.forEach((link) => link.close())
    this.links.clear()
    this.isPlaying = false
  }
}
