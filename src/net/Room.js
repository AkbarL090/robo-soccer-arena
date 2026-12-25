import { ONLINE } from '../config/online'

export class RoomError extends Error {}

function createCode() {
  const picks = crypto.getRandomValues(new Uint32Array(ONLINE.codeLength))
  return Array.from(picks, (pick) => ONLINE.codeLetters[pick % ONLINE.codeLetters.length]).join('')
}

export const cleanCode = (text) => text.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, ONLINE.codeLength)
export const cleanName = (text) => text.replace(/\s+/g, ' ').trim().slice(0, ONLINE.nameLength)

/**
 * Satu ruang di Firebase: daftar pemain, pengaturan, dan titipan pesan untuk memulai
 * sambungan langsung. Isi pertandingan sendiri tidak lewat sini, kecuali sambungan langsung gagal.
 */
export class Room {
  releases = []

  constructor(backend, code, isHost, me) {
    this.backend = backend
    this.code = code
    this.isHost = isHost
    this.me = me
    this.uid = backend.uid
    this.path = `rooms/${code}`
  }

  static async create(backend, { name, look }, settings) {
    const room = new Room(backend, createCode(), true, { name, look, team: 'A' })
    room.settings = settings
    await room.enter()
    return room
  }

  static async join(backend, code, { name, look }) {
    const host = await backend.get(`rooms/${code}/host`)
    if (!host) throw new RoomError('Ruang tidak ditemukan. Periksa lagi kodenya.')
    if (host === backend.uid) throw new RoomError('Ini ruang buatanmu sendiri. Buka dari tab lain untuk bergabung.')
    const players = Object.values((await backend.get(`rooms/${code}/players`)) ?? {})
    const teamSize = Number((await backend.get(`rooms/${code}/settings/teamSize`)) ?? 5)
    if (players.length >= teamSize * 2) throw new RoomError('Ruang sudah penuh.')
    const inA = players.filter((player) => player.team === 'A').length
    const room = new Room(backend, code, false, { name, look, team: inA > players.length - inA ? 'B' : 'A' })
    await room.enter()
    return room
  }

  /** Mendaftar, lalu mendaftar ulang setiap kali koneksi ke Firebase sempat terputus. */
  async enter() {
    this.me.at = this.backend.now()
    await this.register()
    let isFirst = true
    this.keep(
      this.backend.onValue('.info/connected', (isConnected) => {
        if (!isConnected) return
        if (!isFirst) this.register().catch(() => {})
        isFirst = false
      }),
    )
  }

  async register() {
    const { backend, path, uid } = this
    if (this.isHost) {
      await backend.update(path, { host: uid, at: backend.now(), settings: this.settings, [`players/${uid}`]: this.me })
      await backend.removeOnDisconnect(path)
      return
    }
    await backend.set(`${path}/players/${uid}`, this.me)
    await backend.removeOnDisconnect(`${path}/players/${uid}`)
    await backend.removeOnDisconnect(`${path}/link/${uid}`)
  }

  keep(release) {
    this.releases.push(release)
    return release
  }

  onPlayers(listener) {
    this.keep(
      this.backend.onValue(`${this.path}/players`, (players) => {
        const list = Object.entries(players ?? {}).map(([uid, player]) => ({ uid, ...player }))
        listener(list.sort((a, b) => a.at - b.at))
      }),
    )
  }

  onSettings(listener) {
    this.keep(this.backend.onValue(`${this.path}/settings`, (settings) => settings && listener(settings)))
  }

  onHost(listener) {
    this.keep(this.backend.onValue(`${this.path}/host`, (host) => listener(Boolean(host))))
  }

  setSettings(settings) {
    this.settings = settings
    return this.backend.set(`${this.path}/settings`, settings)
  }

  setTeam(uid, team) {
    if (uid === this.uid) this.me.team = team
    return this.backend.set(`${this.path}/players/${uid}/team`, team)
  }

  /** Skin dan senjata boleh diganti selama di lobi. */
  setLook(look) {
    this.me.look = look
    return this.backend.set(`${this.path}/players/${this.uid}/look`, look)
  }

  kick(uid) {
    this.backend.remove(`${this.path}/players/${uid}`)
    return this.backend.remove(`${this.path}/link/${uid}`)
  }

  // ---------- Titipan pesan antara host dan satu pemain ----------

  post(uid, box, message) {
    return this.backend.push(`${this.path}/link/${uid}/${box}`, JSON.stringify(message))
  }

  onPost(uid, box, listener) {
    const path = `${this.path}/link/${uid}/${box}`
    return this.keep(
      this.backend.onAdded(path, (text, key) => {
        listener(JSON.parse(text))
        this.backend.remove(`${path}/${key}`).catch(() => {})
      }),
    )
  }

  postLatest(uid, box, text) {
    return this.backend.set(`${this.path}/link/${uid}/${box}`, text)
  }

  onLatest(uid, box, listener) {
    return this.keep(this.backend.onValue(`${this.path}/link/${uid}/${box}`, (text) => text && listener(text)))
  }

  async leave() {
    this.releases.forEach((release) => release())
    this.releases = []
    const { backend, path, uid } = this
    if (this.isHost) {
      await backend.cancelOnDisconnect(path)
      await backend.remove(path)
      return
    }
    await backend.remove(`${path}/link/${uid}`)
    await backend.remove(`${path}/players/${uid}`)
  }
}
