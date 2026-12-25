import { AudioEngine } from '../audio/AudioEngine'
import { MusicPlayer } from '../audio/MusicPlayer'
import { Collection, isEmote, packLook, readBall, readLook } from '../collection/Collection'
import { matchReward } from '../collection/gacha'
import { GachaScene } from '../collection/GachaScene'
import { ARENAS } from '../config/arenas'
import { Commentator } from '../commentary/Commentator'
import { EYE_CAMERA, FOLLOW_CAMERA } from '../config/camera'
import { DEFAULT_FINISH, DEFAULT_SKIN, EMOTES } from '../config/cosmetics'
import { GACHA_SCENE } from '../config/gachaScene'
import { MATCH, REPLAY } from '../config/match'
import { PHYSICS } from '../config/physics'
import { isTouchDevice } from '../config/quality'
import { displayName } from '../config/teams'
import { PlayerInput } from '../input/PlayerInput'
import { advanceEmotes, startEmote } from '../robot/emotes'
import { defaultPitch } from '../scene/cameraDirector'
import { EffectsDirector } from '../vfx/EffectsDirector'
import { Online } from '../net/Online'
import { clamp } from './math'
import { ReplayPlayer, ReplayRecorder } from './replay'
import { isValidOption, loadSettings, saveSettings } from './settings'
import { MatchSimulation } from './simulation'
import { createStore } from './store'

const FEED_SIZE = 4
// Tautan undangan (?ruang=KODE) langsung menuju layar main bareng.
const FIRST_SCREEN = new URLSearchParams(window.location.search).has('ruang') ? 'bareng' : 'beranda'
const PREPARE_SCREENS = ['tanding', 'bareng', 'senjata']
const FEED_TIME = 5
// Fase saat emote boleh dipakai.
const EMOTE_PHASES = ['countdown', 'playing', 'goal']
// Emote sendiri tidak bisa ditekan beruntun.
const EMOTE_GAP = 0.5

/** Menghubungkan simulasi, input, kamera, suara, efek, dan UI. */
class Game {
  sim = null
  replay = null
  paused = false
  alpha = 1
  accumulator = 0
  // Waktu yang berlalu di layar pada frame ini, sudah termasuk gerak lambat.
  viewDelta = 0
  input = new PlayerInput()
  audio = new AudioEngine()
  effects = new EffectsDirector()
  recorder = new ReplayRecorder()
  view = { yaw: Math.PI / 2, pitch: FOLLOW_CAMERA.pitch, idle: 0, locked: false }
  aim = { point: { x: 0, y: 0, z: 0 }, onTarget: false }
  // Waktu terakhir tembakan pemain mengenai lawan, untuk penanda di crosshair.
  marks = { hit: -9, knockout: -9 }
  clock = 0
  isTouch = isTouchDevice()
  calm = window.matchMedia('(prefers-reduced-motion: reduce)')
  ballHint = { visible: false, x: 0, y: 0, angle: 0 }
  collection = new Collection({ onChange: (state) => this.onCollection(state) })
  // Barang yang sedang dilihat di layar koleksi, belum tentu dimiliki.
  preview = null
  // Tepi kiri panel menu, 0 sampai 1 selebar layar. Dipakai kamera agar robot tidak tertutup.
  panelLeft = 1
  // Adegan membuka peti di layar gacha.
  gacha = null
  lastEmote = -9
  store = createStore({
    ...loadSettings(),
    ...Online.initialState,
    screen: 'judul',
    song: null,
    ownSongs: [],
    ready: false,
    phase: 'menu',
    paused: false,
    replaying: false,
    score: { A: 0, B: 0 },
    seconds: MATCH.duration,
    countdown: 0,
    lastScorer: null,
    controlledNumber: 1,
    controlledTeam: 'A',
    caption: null,
    feed: [],
    voiceProvider: null,
    collection: this.collection.state,
    ballSkin: this.collection.state.equipped.bola,
    previewKind: null,
    gachaView: null,
    reward: null,
  })
  online = new Online(this)
  music = new MusicPlayer({
    audio: this.audio,
    onSong: (song) => this.store.set({ song }),
    onSongs: (ownSongs) => this.store.set({ ownSongs }),
  })
  commentator = new Commentator({ audio: this.audio, onCaption: (caption) => this.store.set({ caption }) })

  constructor() {
    const { sound, commentary, music, musicLevel } = this.store.get()
    this.audio.setLevel(sound)
    this.music.setLevel(musicLevel)
    this.music.setStyle(music)
    this.music.loadOwn()
    this.store.subscribe(() => this.updateMusicScene())
    this.commentator.setMode(commentary)
    this.effects.setTurf(ARENAS[this.store.get().arena].pitch.base)
    this.commentator.voice.load().then((voiceProvider) => this.store.set({ voiceProvider }))
  }

  get isFirstPerson() {
    return !this.replay && this.store.get().cameraMode === 'mata' && this.store.get().phase !== 'menu'
  }

  /** Yang harus digambar: pertandingan, tayangan ulang, atau adegan gacha. */
  get stage() {
    return this.gacha?.stage ?? this.replay?.stage ?? this.sim
  }

  /** Dipanggil setelah Rapier siap. Mengembalikan fungsi pembersih. */
  attach(rapier, world) {
    const sim = new MatchSimulation({ rapier, world, onEvent: (event) => this.handleEvent(event) })
    sim.setTeamSize(Number(this.store.get().teamSize))
    sim.setArena(ARENAS[this.store.get().arena].physics)
    this.sim = sim
    this.hideGacha()
    this.replay = null
    this.dress()
    this.store.set({ ready: true, phase: 'menu', paused: false, replaying: false })
    // <Physics> sudah menghapus dunia beserta semua isinya saat dilepas,
    // jadi di sini cukup melepaskan acuan.
    return () => {
      if (this.sim === sim) this.sim = null
      this.store.set({ ready: false })
    }
  }

  handleEvent(event) {
    if (event.type === 'phase') {
      if (event.phase === 'countdown') {
        this.resetView()
        this.recorder.clear()
      }
      if (event.phase !== 'playing') this.input.reset()
      this.store.set({ phase: event.phase })
    }
    if (event.type === 'goal') {
      this.recorder.markGoal()
      this.store.set({ score: this.sim.score, lastScorer: event.team })
    }
    if (event.type === 'control' && event.robot) this.store.set({ controlledNumber: event.robot.slot + 1, controlledTeam: event.robot.team })
    if (!this.sim) return
    if (event.type === 'emote') startEmote(event.robot, event.id)
    if (event.type === 'goal') this.celebrate(event.team)
    if (event.type === 'phase' && event.phase === 'finished') this.giveReward()
    this.recordCombat(event)
    this.commentator.handleEvent(event, this.sim)
    this.audio.handleEvent(event, this.sim)
    if (event.type === 'goal' || (event.type === 'phase' && event.phase === 'finished' && this.sim.score.A !== this.sim.score.B)) this.music.sting()
    if (event.type === 'phase' && event.phase === 'countdown') this.music.endSting()
    this.effects.handleEvent(event, this.sim)
    if (this.online.isHost) this.online.session.handleEvent(event)
  }

  recordCombat({ type, robot, source }) {
    const byPlayer = source && source === this.sim.controlled
    if (type === 'hit' && byPlayer) this.marks.hit = this.clock
    if (type !== 'knockout') return
    if (byPlayer) this.marks.knockout = this.clock
    const entry = { id: this.clock + Math.random(), by: source && displayName(source), team: source?.team, name: displayName(robot), until: this.clock + FEED_TIME }
    this.store.set({ feed: [...this.store.get().feed, entry].slice(-FEED_SIZE) })
  }

  updateMusicScene() {
    const { phase, screen } = this.store.get()
    if (phase === 'menu') this.music.setScene(PREPARE_SCREENS.includes(screen) ? 'siapkan' : 'menu')
    else this.music.setScene(phase === 'finished' ? 'siapkan' : null)
  }

  unlockAudio() {
    this.audio.unlock()
    this.music.unlock()
  }

  /** Dari layar judul ke menu. */
  openMenu() {
    if (this.store.get().screen !== 'judul') return
    this.unlockAudio()
    this.audio.playSample('mulai', { volume: 0.7 })
    this.store.set({ screen: FIRST_SCREEN })
  }

  /** Klip suara baru diunduh jika memang akan didengar. */
  prepareVoice() {
    const { commentary, sound } = this.store.get()
    if (commentary === 'suara' && sound !== 'mati') this.commentator.voice.preload()
  }

  resetView() {
    this.view.yaw = ((this.sim?.controlled?.direction ?? 1) * Math.PI) / 2
    this.view.pitch = defaultPitch(this.store.get().cameraMode, this.sim?.hasWeapons)
    this.view.idle = 0
  }

  /** Memajukan permainan dengan langkah tetap, berapa pun FPS layarnya. */
  frame(delta) {
    this.viewDelta = 0
    if (!this.sim || this.isFrozen) return
    const elapsed = Math.min(delta, PHYSICS.maxFrameTime)
    if (this.gacha) this.playGacha(elapsed)
    else if (this.replay) this.playReplay(elapsed)
    else if (this.online.isGuestPlaying) this.playAsGuest(elapsed)
    else this.playMatch(elapsed)
    this.clock += elapsed
    advanceEmotes(this.sim.robots, this.viewDelta)
    // Di layar koleksi, emote yang dilihat diulang terus.
    if (this.preview?.kind === 'emote' && !this.previewRobot.emote) startEmote(this.previewRobot, this.preview.id)
    this.pruneFeed()
    this.commentator.update(elapsed, this.sim)
    this.audio.setDucked(this.commentator.isTalking)
    this.effects.update(this.viewDelta, this.stage)
    this.audio.setExcitement(this.effects.excitement)
  }

  /** Main bareng tidak bisa dijeda, karena orang lain masih bermain. */
  get isFrozen() {
    return this.paused && !this.online.isPlaying
  }

  pruneFeed() {
    const { feed } = this.store.get()
    if (feed.length && feed[0].until < this.clock) this.store.set({ feed: feed.slice(1) })
  }

  playReplay(elapsed) {
    this.viewDelta = elapsed * REPLAY.speed
    this.alpha = 1
    if (this.replay.advance(elapsed)) this.endReplay()
  }

  playMatch(elapsed) {
    const { sim } = this
    const { isPlaying } = this.online
    // Gerak lambat hanya saat main sendiri, supaya waktu semua pemain tetap sama.
    this.viewDelta = isPlaying ? elapsed : elapsed * this.effects.consumeTimeScale(elapsed)
    this.accumulator += this.viewDelta
    while (this.accumulator >= PHYSICS.timeStep) {
      this.accumulator -= PHYSICS.timeStep
      if (sim.phase === 'playing' && sim.controlled) this.readInput(PHYSICS.timeStep)
      sim.step(PHYSICS.timeStep)
      if (isPlaying) continue
      this.recorder.capture(sim, PHYSICS.timeStep)
      if (this.shouldReplay()) {
        this.startReplay()
        break
      }
    }
    this.alpha = this.accumulator / PHYSICS.timeStep
    if (isPlaying) this.online.session.afterSteps(elapsed)
    this.publishClock()
  }

  playAsGuest(elapsed) {
    this.viewDelta = elapsed
    this.alpha = 1
    this.online.session.frame(elapsed)
    this.publishClock()
  }

  /** Kejadian kiriman host. Fase dan skor disalin dulu, lalu diproses seperti biasa. */
  playRemoteEvent(event) {
    const { sim } = this
    // Emote sendiri sudah tampil sejak tombolnya ditekan.
    if (event.type === 'emote' && (event.robot === sim.controlled || !event.robot || !isEmote(event.id))) return
    if (event.type === 'phase') sim.phase = event.phase
    if (event.type === 'goal') Object.assign(sim, { score: event.score, lastScorer: event.team })
    if (event.type === 'phase' && event.phase === 'countdown') this.input.reset()
    this.handleEvent(event)
  }

  publishClock() {
    this.store.set({ seconds: Math.ceil(this.sim.timeLeft), countdown: Math.ceil(this.sim.phaseTime) })
  }

  readInput(dt) {
    this.input.apply(this.sim, this.view.yaw, dt, { aim: this.aim, faceView: this.isFirstPerson })
  }

  shouldReplay() {
    return this.sim.phase === 'goal' && this.sim.phaseTime < PHYSICS.timeStep * 3 && this.recorder.frames.length > 30
  }

  startReplay() {
    this.replay = new ReplayPlayer(this.recorder.frames, this.sim)
    this.recorder.clear()
    this.accumulator = 0
    this.audio.play('whoosh')
    this.store.set({ replaying: true })
  }

  endReplay() {
    if (!this.replay) return
    this.replay = null
    this.input.reset()
    this.audio.play('whoosh')
    this.store.set({ replaying: false })
  }

  look(dx, dy, sensitivity) {
    const { minPitch, maxPitch } = this.pitchRange()
    this.view.yaw -= dx * sensitivity
    this.view.pitch = clamp(this.view.pitch + dy * sensitivity, minPitch, maxPitch)
    this.view.idle = 0
  }

  pitchRange() {
    if (this.store.get().cameraMode === 'mata') return EYE_CAMERA
    return { minPitch: this.sim?.hasWeapons ? FOLLOW_CAMERA.shoulder.minPitch : FOLLOW_CAMERA.minPitch, maxPitch: FOLLOW_CAMERA.maxPitch }
  }

  start() {
    if (!this.sim) return
    this.unlockAudio()
    if (this.online.room) {
      this.startAsHost()
      return
    }
    this.clearStage()
    this.dress()
    this.sim.autoSwitch = this.store.get().switchMode === 'otomatis'
    const { difficulty, mode, weapon } = this.store.get()
    this.sim.playerWeapon = weapon
    this.sim.start(difficulty, { hasWeapons: mode === 'senjata' })
    this.resetView()
    this.store.set({ score: this.sim.score, lastScorer: null })
  }

  // ---------- Main bareng ----------

  startAsHost() {
    const { sim, online } = this
    if (!online.isHost) return
    this.clearStage()
    const { difficulty, mode, weapon } = this.store.get()
    sim.playerWeapon = weapon
    sim.pilots.clear()
    sim.isShared = true
    this.store.set({ ballSkin: this.collection.state.equipped.bola })
    sim.start(difficulty, { withPlayer: false, hasWeapons: mode === 'senjata' })
    online.session.begin()
    sim.setControlled(online.session.robotOf(online.room.uid))
    this.resetView()
    this.store.set({ score: sim.score, lastScorer: null })
  }

  startAsGuest({ settings, seat, names, looks = {}, ball, phase, score, lastScorer }) {
    this.clearStage()
    this.applySettings(settings)
    const { sim } = this
    Object.assign(sim, { isShared: true, hasWeapons: settings.mode === 'senjata', phase, score, lastScorer })
    this.setPlayerNames(names, looks)
    this.store.set({ ballSkin: readBall(ball) })
    sim.placeForKickoff()
    sim.playerWeapon = this.store.get().weapon
    sim.setControlled(null)
    sim.setControlled(sim.robotById(seat))
    this.store.set({ score, lastScorer })
    this.handleEvent({ type: 'phase', phase })
    this.resetView()
  }

  setPlayerNames(names, looks = {}) {
    this.sim?.robots.forEach((robot) => {
      robot.playerName = names[robot.id] ?? null
      const { skin, finish } = readLook(looks[robot.id])
      Object.assign(robot, { skin, finish })
    })
  }

  // ---------- Koleksi: skin, bola, emote ----------

  onCollection(collection) {
    // Dipanggil juga saat koleksi pertama dibuat, sebelum store siap.
    this.store?.set({ collection })
    this.dress()
    this.online?.updateLook()
  }

  /** Tampilan yang dikirim ke pemain lain saat main bareng. */
  get myLook() {
    const { skin, senjata } = this.collection.state.equipped
    return packLook({ skin, weapon: this.store.get().weapon, finish: senjata })
  }

  /** Main sendiri: seluruh Tim A memakai skinmu. Saat main bareng, skin diatur per orang. */
  dress() {
    if (!this.sim || this.online?.isPlaying) return
    const { equipped } = this.collection.state
    const { preview } = this
    const skin = preview?.kind === 'skin' ? preview.id : equipped.skin
    this.sim.robots.forEach((robot) => {
      const isMine = robot.team === 'A'
      robot.skin = isMine ? skin : DEFAULT_SKIN
      robot.finish = isMine ? equipped.senjata : DEFAULT_FINISH
    })
    this.store.set({ ballSkin: preview?.kind === 'bola' ? preview.id : equipped.bola })
  }

  /** Mencoba barang pada robot di menu. null = kembali ke yang sedang dipakai. */
  showPreview(item) {
    this.preview = item
    this.store.set({ previewKind: item?.kind ?? null })
    this.dress()
    const model = this.previewRobot
    if (!model) return
    model.emote = null
    if (item?.kind === 'emote') startEmote(model, item.id)
  }

  /** Kapten Tim A, robot yang disorot kamera di layar koleksi. */
  get previewRobot() {
    return this.sim?.robotById('A2') ?? null
  }

  // ---------- Adegan gacha ----------

  showGacha() {
    if (!this.sim || this.gacha) return
    this.showPreview(null)
    this.gacha = new GachaScene(this.sim.robots)
    this.store.set({ gachaView: 'siap' })
  }

  hideGacha() {
    if (!this.gacha) return
    this.gacha = null
    this.store.set({ gachaView: null })
  }

  /** Robot menendang bola ke peti, lalu hadiahnya keluar. */
  openChest(prize, options) {
    if (!this.gacha) return
    this.gacha.open(prize, options)
    if (this.calm.matches) this.gacha.skip()
    this.store.set({ gachaView: 'tendang' })
  }

  playGacha(elapsed) {
    this.viewDelta = elapsed
    this.alpha = 1
    for (const event of this.gacha.advance(elapsed)) this.handleGachaEvent(event)
  }

  handleGachaEvent({ type, rank }) {
    const { audio, effects, gacha } = this
    const { chest, z } = GACHA_SCENE
    if (type === 'tendang') {
      audio.play('kick', 0.8)
      effects.onStrike({ kind: 'kick', robot: gacha.kicker, speed: 17 }, gacha.stage.ball)
    } else if (type === 'bentur') {
      audio.play('clank', 1)
      effects.burst({ x: chest.x - 0.5, y: 0.45, z: z + 0.1 }, 26, 5, [3.4, 2.6, 1.5])
      effects.addShake(0.35)
    } else if (type === 'guncang') {
      audio.play('clank', 0.25 + rank * 0.15)
      effects.addShake(0.08 + rank * 0.05)
    } else if (type === 'buka') {
      const { rarity } = gacha.prize
      effects.reveal({ x: chest.x, z }, rarity)
      audio.playSample(rarity === 'biasa' ? 'buka' : rarity === 'langka' ? 'buka-langka' : 'buka-epik', { volume: 0.7 })
    } else if (type === 'selesai') this.store.set({ gachaView: 'hasil' })
  }

  emote(slot) {
    const id = this.collection.state.equipped.emotes[slot]
    const robot = this.sim?.controlled
    if (!id || !robot || this.replay || !EMOTE_PHASES.includes(this.sim.phase) || this.clock - this.lastEmote < EMOTE_GAP) return
    this.lastEmote = this.clock
    this.handleEvent({ type: 'emote', robot, id })
    if (this.online.isGuestPlaying) this.online.session.sendEmote(id)
  }

  /** Sebagian robot AI ikut berselebrasi. Dipilih dari skor, supaya sama di semua layar. */
  celebrate(team) {
    const { sim } = this
    const ids = Object.keys(EMOTES)
    const { A, B } = sim.score
    for (const robot of sim.robots) {
      if (robot.team !== team || robot.playerName || robot === sim.controlled || robot.slot % 2 === 1) continue
      startEmote(robot, ids[(A * 3 + B * 5 + robot.slot * 2) % ids.length])
    }
  }

  giveReward() {
    const { controlled, score } = this.sim
    if (!controlled) return
    const reward = matchReward(score, controlled.team)
    this.collection.earn(reward.coins)
    this.store.set({ reward })
  }

  /** Host menutup pertandingan dan semua orang kembali ke lobi. */
  backToLobby() {
    if (this.online.isHost) this.online.session.end()
    this.toLobby()
  }

  toLobby() {
    this.store.set({ screen: 'bareng' })
    this.showMenu()
  }

  leaveOnline() {
    this.applySettings(loadSettings())
    this.toLobby()
  }

  /** Pengaturan dari ruang bersama tidak menimpa pilihan pribadi yang tersimpan. */
  applySettings(settings) {
    for (const [key, value] of Object.entries(settings)) if (isValidOption(key, value)) this.applyOption(key, value)
  }

  go(screen) {
    this.unlockAudio()
    if (this.preview && screen !== 'koleksi') this.showPreview(null)
    if (screen !== 'koleksi') this.hideGacha()
    this.store.set({ screen })
  }

  /** Dari layar senjata kembali ke persiapan laga atau lobi. */
  closeWeapons() {
    this.go(this.online.room ? 'bareng' : 'tanding')
  }

  toMenu() {
    if (this.online.room) this.online.leave()
    else this.showMenu()
  }

  showMenu() {
    this.clearStage()
    this.setPlayerNames({})
    this.sim?.toMenu()
    this.dress()
  }

  clearStage() {
    this.prepareVoice()
    this.setPaused(false)
    this.replay = null
    this.recorder.clear()
    this.effects.reset()
    this.commentator.reset()
    if (this.preview) this.showPreview(null)
    this.hideGacha()
    this.sim?.robots.forEach((robot) => {
      robot.emote = null
    })
    this.store.set({ replaying: false, feed: [] })
  }

  setPaused(paused) {
    this.paused = paused
    this.accumulator = 0
    this.input.reset()
    if (!this.online.isPlaying) this.audio.setPaused(paused)
    if (paused && !this.online.isPlaying) this.commentator.clear()
    this.store.set({ paused })
  }

  /** Jeda hanya berlaku selama pertandingan berjalan. */
  pause() {
    const { phase } = this.store.get()
    if (phase !== 'menu' && phase !== 'finished') this.setPaused(true)
  }

  setOption(key, value) {
    this.applyOption(key, value)
    saveSettings(this.store.get())
    if (key === 'weapon') this.online.updateLook()
  }

  applyOption(key, value) {
    this.store.set({ [key]: value })
    if (key === 'sound') this.audio.setLevel(value)
    if (key === 'music') this.music.setStyle(value)
    if (key === 'musicLevel') this.music.setLevel(value)
    if (key === 'commentary') this.commentator.setMode(value)
    if (key === 'arena') {
      this.sim?.setArena(ARENAS[value].physics)
      this.effects.setTurf(ARENAS[value].pitch.base)
    }
    if (key === 'teamSize') {
      this.sim?.setTeamSize(Number(value))
      this.dress()
    }
    if (key === 'cameraMode') this.view.pitch = defaultPitch(value, this.sim?.hasWeapons)
    if (key === 'switchMode' && this.sim) this.sim.autoSwitch = value === 'otomatis'
  }
}

export const game = new Game()
