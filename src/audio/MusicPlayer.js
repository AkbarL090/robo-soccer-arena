import { BUILT_IN, MUSIC_LEVELS, MUSIC_TIMING } from '../config/music'
import { ownMusic } from './ownMusic'

/** Memutar satu lagu lewat elemen audio, supaya berkas panjang tidak perlu dimuat seluruhnya. */
class Deck {
  constructor(ctx, out, onEnd) {
    this.element = new Audio()
    this.element.preload = 'auto'
    this.element.addEventListener('ended', () => onEnd(this))
    this.gain = ctx.createGain()
    this.gain.gain.value = 0
    ctx.createMediaElementSource(this.element).connect(this.gain).connect(out)
    this.ctx = ctx
  }

  fadeTo(level, time) {
    const { gain } = this.gain
    const now = this.ctx.currentTime
    gain.cancelScheduledValues(now)
    gain.setValueAtTime(gain.value, now)
    gain.linearRampToValueAtTime(level, now + time)
  }

  async start(song, time) {
    clearTimeout(this.timer)
    this.song = song
    this.element.src = song.url
    this.element.currentTime = song.start ?? 0
    this.fadeTo(1, time)
    await this.element.play()
  }

  stop(time) {
    this.song = null
    this.fadeTo(0, time)
    clearTimeout(this.timer)
    this.timer = setTimeout(() => this.element.pause(), time * 1000 + 50)
  }
}

/** Musik menu dan sengatan gol. Tidak ada musik selama bola bergulir, seperti di stadion. */
export class MusicPlayer {
  style = 'mati'
  level = 'sedang'
  scene = null
  own = []
  turns = {}
  active = null

  constructor({ audio, onSong, onSongs }) {
    Object.assign(this, { audio, onSong, onSongs })
  }

  /** Dipanggil setelah browser mengizinkan audio. */
  unlock() {
    const { ctx } = this.audio
    if (!ctx || this.decks) return
    this.bus = ctx.createGain()
    this.bus.gain.value = MUSIC_LEVELS[this.level].gain
    this.bus.connect(this.audio.musicBus)
    const onEnd = (deck) => {
      if (deck === this.active && !this.isSting) this.next()
    }
    this.decks = [new Deck(ctx, this.bus, onEnd), new Deck(ctx, this.bus, onEnd)]
    this.play()
  }

  setStyle(style) {
    if (this.style === style) return
    this.style = style
    this.play()
  }

  setLevel(level) {
    this.level = level
    this.bus?.gain.setTargetAtTime(MUSIC_LEVELS[level].gain, this.audio.ctx.currentTime, 0.1)
  }

  /** scene: menu, siapkan, atau null saat bertanding. */
  setScene(scene) {
    if (this.scene === scene) return
    this.scene = scene
    if (!this.isSting || scene) this.play()
  }

  // ---------- Daftar lagu ----------

  /** Tempat yang belum diisi pemain memakai lagu bawaan. */
  songsFor(slot) {
    if (this.style === 'mati') return []
    if (this.style !== 'sendiri') return BUILT_IN[this.style][slot]
    const mine = this.own.filter((song) => song.slot === slot)
    return mine.length ? mine : BUILT_IN.indonesia[slot]
  }

  async loadOwn() {
    try {
      const songs = await ownMusic.list()
      this.own.forEach(({ url }) => URL.revokeObjectURL(url))
      this.own = songs.map((song) => ({ ...song, url: URL.createObjectURL(song.blob) }))
      this.onSongs(this.own.map(({ id, title, slot, start }) => ({ id, title, slot, start })))
    } catch {
      this.onSongs([])
    }
  }

  async addOwn(files, slot) {
    for (const file of files) await ownMusic.add(file, slot)
    await this.reloadOwn()
  }

  async updateOwn(id, change) {
    const { title, slot, start, blob } = this.own.find((item) => item.id === id)
    await ownMusic.save({ id, title, slot, start, blob, ...change })
    await this.reloadOwn()
  }

  async removeOwn(id) {
    await ownMusic.remove(id)
    await this.reloadOwn()
  }

  async reloadOwn() {
    await this.loadOwn()
    if (this.style === 'sendiri') this.play()
  }

  // ---------- Pemutaran ----------

  play() {
    this.isSting = false
    clearTimeout(this.stingTimer)
    if (!this.decks) return
    const songs = this.scene ? this.songsFor(this.scene) : []
    if (!songs.length) {
      this.active?.stop(MUSIC_TIMING.fade)
      this.active = null
      this.onSong(null)
      return
    }
    const turn = this.turns[this.scene] ?? 0
    this.cue(songs[turn % songs.length], MUSIC_TIMING.fade)
  }

  /** Lagu berikutnya di tempat ini, lalu bergantian dengan lagu tempat lain. */
  next() {
    if (!this.scene) return
    const other = this.scene === 'menu' ? 'siapkan' : 'menu'
    const songs = [...this.songsFor(this.scene), ...this.songsFor(other)]
    if (!songs.length) return
    const index = songs.findIndex(({ url }) => url === this.active?.song?.url)
    this.cue(songs[(index + 1) % songs.length], MUSIC_TIMING.fade)
  }

  cue(song, time) {
    if (this.active?.song?.url === song.url && !this.active.element.ended) return
    const deck = this.decks.find((item) => item !== this.active)
    this.active?.stop(time)
    this.active = deck
    // Browser bisa menolak, misalnya berkas rusak. Game tetap berjalan tanpa musik.
    deck.start(song, time).catch(() => {})
    this.onSong(song.title)
  }

  /** Potongan lagu saat gol dan kemenangan. Setelahnya musik kembali sesuai layar. */
  sting() {
    const songs = this.songsFor('gol')
    if (!this.decks || !songs.length) return
    this.turns.gol = (this.turns.gol ?? -1) + 1
    this.active?.stop(0.1)
    this.active = null
    this.cue(songs[this.turns.gol % songs.length], 0.05)
    this.isSting = true
    clearTimeout(this.stingTimer)
    this.stingTimer = setTimeout(() => this.endSting(), MUSIC_TIMING.sting * 1000)
  }

  endSting() {
    if (!this.isSting) return
    this.isSting = false
    clearTimeout(this.stingTimer)
    this.active?.stop(MUSIC_TIMING.stingFade)
    this.active = null
    this.play()
  }
}
