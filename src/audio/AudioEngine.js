import { WEAPONS } from '../config/weapons'
import { SOUND_LEVELS } from '../config/audio'
import { clamp } from '../match/math'
import { Samples } from './samples'
import * as synth from './synth'

const HEARING_RANGE = 26
const MAX_STEPS_PER_SECOND = 14

/**
 * Suara komentator dibuat seperti siaran TV: nada rendah dipotong, artikulasi ditonjolkan,
 * volumenya diratakan, dan ada pantulan tipis dari pengeras suara stadion.
 */
function createBroadcastChain(ctx, out) {
  const input = ctx.createGain()
  const cut = ctx.createBiquadFilter()
  cut.type = 'highpass'
  cut.frequency.value = 130
  const presence = ctx.createBiquadFilter()
  presence.type = 'peaking'
  presence.frequency.value = 2900
  presence.Q.value = 0.9
  presence.gain.value = 4
  const press = ctx.createDynamicsCompressor()
  press.threshold.value = -24
  press.ratio.value = 4
  press.attack.value = 0.004
  press.release.value = 0.16
  const level = ctx.createGain()
  level.gain.value = 1.5
  input.connect(cut).connect(presence).connect(press).connect(level).connect(out)

  const echo = ctx.createDelay(0.5)
  echo.delayTime.value = 0.13
  const far = ctx.createBiquadFilter()
  far.type = 'lowpass'
  far.frequency.value = 2200
  const amount = ctx.createGain()
  amount.gain.value = 0.16
  press.connect(echo).connect(far).connect(amount).connect(out)
  return input
}

/** Memutar suara permainan. Aman dipanggil sebelum browser mengizinkan audio. */
export class AudioEngine {
  ctx = null
  level = 'penuh'
  listener = { x: 0, z: 0, yaw: 0 }
  lastStep = 0
  samples = new Samples()

  /** Browser hanya mengizinkan audio setelah pengguna menekan sesuatu. */
  unlock() {
    if (!this.ctx) {
      const Context = window.AudioContext ?? window.webkitAudioContext
      if (!Context) return
      this.connect(new Context())
    }
    if (this.ctx.state === 'suspended' && !this.isPaused) this.ctx.resume().catch(() => {})
  }

  connect(ctx) {
    this.ctx = ctx
    this.noise = synth.createNoise(ctx)
    this.master = ctx.createGain()
    this.master.gain.value = SOUND_LEVELS[this.level].gain
    // Kompresor menahan puncak saat banyak suara bertumpuk, misalnya ketika gol.
    const limiter = ctx.createDynamicsCompressor()
    limiter.threshold.value = -14
    limiter.ratio.value = 8
    limiter.attack.value = 0.003
    limiter.release.value = 0.2
    this.master.connect(limiter).connect(ctx.destination)
    this.crowdBus = ctx.createGain()
    this.crowdBus.connect(this.master)
    this.samples.load(ctx)
    this.musicBus = ctx.createGain()
    this.musicBus.connect(this.master)
    this.voiceBus = createBroadcastChain(ctx, this.master)
    this.crowd = synth.ambience(ctx, this.noise, this.crowdBus)
  }

  setLevel(level) {
    this.level = level
    this.master?.gain.setTargetAtTime(SOUND_LEVELS[level].gain, this.ctx.currentTime, 0.05)
  }

  setPaused(paused) {
    this.isPaused = paused
    if (!this.ctx) return
    if (paused) this.ctx.suspend().catch(() => {})
    else this.ctx.resume().catch(() => {})
  }

  get isReady() {
    return this.ctx?.state === 'running' && this.level !== 'mati'
  }

  /** Penonton dipelankan saat komentator berbicara. */
  setDucked(ducked) {
    if (this.isDucked === ducked || !this.ctx) return
    this.isDucked = ducked
    this.crowdBus.gain.setTargetAtTime(ducked ? 0.35 : 1, this.ctx.currentTime, 0.15)
    this.musicBus.gain.setTargetAtTime(ducked ? 0.4 : 1, this.ctx.currentTime, 0.12)
  }

  play(name, value, delay = 0) {
    if (this.isReady) synth[name](this.ctx, this.noise, this.master, this.ctx.currentTime + delay, value)
  }

  /** Suara dari berkas. Jika berkasnya belum ada, memakai suara sintetis bernama `fallback`. */
  playSample(name, { volume = 1, delay = 0, rate = 1, fallback = null, value } = {}) {
    if (!this.isReady) return
    const isPlayed = this.samples.play(name, this.master, this.ctx.currentTime + delay, volume, rate)
    if (!isPlayed && fallback) this.play(fallback, value, delay)
  }

  /** Sorakan berkas digabung dengan gemuruh sintetis, supaya tidak terdengar sama setiap kali. */
  cheer(power, delay) {
    this.play('cheer', power * 0.6, delay)
    this.playSample(`sorak-${1 + Math.floor(Math.random() * 2)}`, { volume: 0.55 * power, delay, rate: 0.94 + Math.random() * 0.1 })
  }

  /** Suara di lapangan: makin jauh makin pelan, dan bergeser ke kiri atau kanan. */
  playAt(name, value, { x, z }) {
    if (!this.isReady) return
    const dx = x - this.listener.x
    const dz = z - this.listener.z
    const range = Math.hypot(dx, dz)
    const volume = clamp(1 - range / HEARING_RANGE, 0, 1) ** 1.5
    if (volume < 0.02) return
    const { yaw } = this.listener
    const right = range ? (-Math.cos(yaw) * dx + Math.sin(yaw) * dz) / range : 0

    const gain = this.ctx.createGain()
    gain.gain.value = volume
    const pan = this.ctx.createStereoPanner?.()
    if (pan) {
      pan.pan.value = right * 0.7
      gain.connect(pan).connect(this.master)
    } else gain.connect(this.master)
    synth[name](this.ctx, this.noise, gain, this.ctx.currentTime, value)
  }

  step(position, power) {
    if (!this.isReady || this.ctx.currentTime - this.lastStep < 1 / MAX_STEPS_PER_SECOND) return
    this.lastStep = this.ctx.currentTime
    this.playAt('step', power, position)
  }

  /** excitement 0 sampai 1 */
  setExcitement(excitement) {
    if (this.ctx?.state === 'running') this.crowd.setLevel(excitement, 0.5)
  }

  handleEvent(event, sim) {
    const { ball } = sim
    const power = clamp((event.speed ?? 0) / 20, 0, 1)
    if (event.type === 'strike' && (event.kind === 'kick' || event.kind === 'pass')) this.playAt('kick', power, ball)
    else if (event.type === 'tackle') this.playAt('clank', 1, ball)
    else if (event.type === 'save') {
      this.playAt('clank', 0.5, ball)
      this.play('gasp', 0.8)
    } else if (event.type === 'bounce') this.playBounce(event, power, ball)
    else if (event.type === 'goal') {
      this.play('horn')
      this.cheer(event.team === 'A' ? 1 : 0.7, 0.1)
    } else if (event.type === 'phase') this.playPhase(event.phase, sim)
    else this.playCombat(event, sim)
  }

  playCombat(event, sim) {
    const { type, robot } = event
    const isPlayer = robot && robot === sim.controlled
    // Suara milik pemain sendiri selalu terdengar jelas.
    const place = isPlayer ? this.listener : robot
    if (type === 'fire') this.playAt(WEAPONS[event.weapon].sound, 0, place)
    else if (type === 'explode') this.playAt('explosion', 0, event)
    else if (type === 'impact') this.playAt('impact', 0, event)
    else if (type === 'hit' && event.source === sim.controlled) this.play('hitMark')
    else if (type === 'knockout') this.playAt('powerDown', 0, place)
    else if (type === 'reboot') this.playAt('powerUp', 0, place)
    else if (type === 'blocked') this.playAt('shieldHit', 0, place)
    else if (type === 'thunder') this.playAt('thunder', 0, place)
    else if (type === 'skill') this.playAt({ dash: 'whoosh', perisai: 'shieldUp', petir: 'charge' }[event.skill], 0, place)
  }

  playBounce({ surface }, power, ball) {
    if (surface === 'post') {
      this.playAt('post', power, ball)
      this.play('gasp', 1)
    } else if (surface === 'robot') this.playAt('clank', power * 0.5, ball)
    else this.playAt(surface, power, ball)
  }

  playPhase(phase, sim) {
    if (phase === 'playing') this.playSample('peluit', { volume: 0.6, fallback: 'whistle', value: 0.35 })
    else if (phase === 'finished') {
      this.playSample('peluit', { volume: 0.6, fallback: 'whistle', value: 0.25 })
      this.playSample('peluit', { volume: 0.6, delay: 0.55, fallback: 'whistle', value: 0.25 })
      this.playSample('peluit-panjang', { volume: 0.65, delay: 1.1, fallback: 'whistle', value: 0.9 })
      if (sim.score.A !== sim.score.B) this.cheer(sim.score.A > sim.score.B ? 1 : 0.6, 1.5)
    }
  }
}
