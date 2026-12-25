import { ONLINE, isOnlineReady } from '../config/online'
import { createBackgroundClock } from './backgroundClock'
import { ClientSession } from './ClientSession'
import { HostSession } from './HostSession'
import { cleanCode, cleanName, Room, RoomError } from './Room'

const NAME_KEY = 'robo-soccer-arena-nama'
const SHARED_SETTINGS = ['mode', 'teamSize', 'arena', 'difficulty']

const readName = () => {
  try {
    return localStorage.getItem(NAME_KEY) ?? ''
  } catch {
    return ''
  }
}

/** Pesan yang bisa ditindaklanjuti untuk kegagalan yang umum. */
function explain(error) {
  if (error instanceof RoomError) return error.message
  const code = String(error?.code ?? error?.message ?? '')
  if (/operation-not-allowed|configuration-not-found|admin-restricted/i.test(code)) {
    return 'Login anonim belum aktif. Nyalakan di Firebase Console, bagian Authentication.'
  }
  if (/api-key|invalid-app|FIREBASE FATAL|invalid_argument/i.test(code)) return 'Konfigurasi Firebase belum benar. Lihat docs/ONLINE.md.'
  if (/permission/i.test(code)) return 'Firebase menolak akses. Pastikan aturan dari database.rules.json sudah dipasang.'
  if (/network/i.test(code)) return 'Tidak ada koneksi ke Firebase. Periksa internetmu.'
  return 'Gagal terhubung ke Firebase. Coba lagi sebentar lagi.'
}

const withTimeout = (promise, time) => {
  let timer
  const limit = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error('network')), time)
  })
  return Promise.race([promise, limit]).finally(() => clearTimeout(timer))
}

/** Pintu masuk main bareng untuk UI: ruang, daftar pemain, dan pertandingan bersama. */
export class Online {
  room = null
  session = null
  stopClock = null

  constructor(game) {
    this.game = game
  }

  static initialState = { online: null, onlineError: null, onlineBusy: false, playerName: readName(), isOnlineReady }

  get isPlaying() {
    return Boolean(this.session?.isPlaying)
  }

  get isHost() {
    return Boolean(this.room?.isHost)
  }

  /** Pemain yang bergabung hanya menampilkan pertandingan, simulasinya ada di host. */
  get isGuestPlaying() {
    return this.isPlaying && !this.isHost
  }

  setName(name) {
    const playerName = name.slice(0, ONLINE.nameLength)
    this.game.store.set({ playerName })
    try {
      localStorage.setItem(NAME_KEY, playerName)
    } catch {
      // Nama tetap dipakai selama halaman terbuka.
    }
  }

  get name() {
    return cleanName(this.game.store.get().playerName) || 'Pemain'
  }

  get profile() {
    return { name: this.name, look: this.game.myLook }
  }

  sharedSettings() {
    const state = this.game.store.get()
    return Object.fromEntries(SHARED_SETTINGS.map((key) => [key, state[key]]))
  }

  async open(connect) {
    const { store } = this.game
    if (store.get().onlineBusy) return
    store.set({ onlineBusy: true, onlineError: null })
    try {
      const { openBackend } = await import('./firebaseBackend')
      const backend = await withTimeout(openBackend(), 15000)
      this.enter(await withTimeout(connect(backend), 15000))
    } catch (error) {
      console.warn('Main bareng gagal:', error)
      store.set({ onlineError: explain(error) })
    } finally {
      store.set({ onlineBusy: false })
    }
  }

  create() {
    return this.open((backend) => Room.create(backend, this.profile, this.sharedSettings()))
  }

  join(code) {
    return this.open((backend) => Room.join(backend, cleanCode(code), this.profile))
  }

  enter(room) {
    const { game } = this
    this.room = room
    const onChange = () => this.publish()
    if (room.isHost) {
      this.session = new HostSession({ game, room, onChange })
      this.stopClock = createBackgroundClock((delta) => this.isPlaying && game.frame(delta))
    } else {
      this.session = new ClientSession({
        game,
        room,
        onChange,
        onStart: (message) => game.startAsGuest(message),
        onLobby: () => game.toLobby(),
        onNames: (names, looks) => game.setPlayerNames(names, looks),
        onKicked: () => this.leave('Kamu dikeluarkan dari ruang oleh host.'),
      })
      room.onSettings((settings) => {
        if (!this.isPlaying) game.applySettings(settings)
      })
      room.onHost((isPresent) => this.watchHost(isPresent))
    }
    room.onPlayers((players) => {
      const mine = players.find(({ uid }) => uid === room.uid)
      // Firebase menghapus data saat koneksi putus, jadi daftar ulang begitu ruang tersedia lagi.
      if (!mine) {
        if (this.hostPresent) room.register().catch(() => {})
        return
      }
      room.me.team = mine.team
      this.players = players
      if (room.isHost) this.session.setPlayers(players)
      this.publish()
    })
  }

  /** Host yang hilang sebentar diberi waktu untuk tersambung lagi. */
  watchHost(isPresent) {
    clearTimeout(this.hostTimer)
    const isBack = isPresent && this.hostPresent === false
    this.hostPresent = isPresent
    if (isBack) this.room.register().catch(() => {})
    if (isPresent) return
    this.hostTimer = setTimeout(() => this.leave('Ruang ditutup oleh host.'), ONLINE.hostGrace)
  }

  publish() {
    if (!this.room || !this.players) return
    this.game.store.set({
      online: {
        code: this.room.code,
        isHost: this.isHost,
        uid: this.room.uid,
        players: this.players.map((player) => ({ ...player, link: this.session.linkKind(player.uid) })),
      },
    })
  }

  // ---------- Tindakan di lobi ----------

  changeSetting(key, value) {
    this.game.applySettings({ [key]: value })
    this.room.setSettings(this.sharedSettings()).catch(() => {})
  }

  updateLook() {
    const look = this.game.myLook
    if (!this.room || this.room.me.look === look) return
    this.room.setLook(look).catch(() => {})
  }

  setTeam(uid, team) {
    this.room.setTeam(uid, team).catch(() => {})
  }

  kick(uid) {
    this.session.kick(uid)
  }

  async leave(reason = null) {
    const { room, session, game } = this
    if (!room) return
    clearTimeout(this.hostTimer)
    session.close()
    this.stopClock?.()
    Object.assign(this, { room: null, session: null, stopClock: null, players: null })
    game.store.set({ online: null, onlineError: reason })
    game.leaveOnline()
    await room.leave().catch(() => {})
  }
}
