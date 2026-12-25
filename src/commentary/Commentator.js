import { displayName } from '../config/teams'
import { FIELD } from '../config/field'
import { fillLine } from './clips'
import { LINES } from './lines'
import { SpeechVoice } from './SpeechVoice'

// Makin besar makin penting. Kalimat penting memotong kalimat yang sedang diucapkan.
const PRIORITY = {
  santai: 1, serangan: 2, tackle: 2, tiang: 4, simpan: 4, tumbang: 3, beruntun: 4, tumbangKiper: 5,
  petir: 5, tahanPetir: 6, semenit: 6, sepuluh: 7, mulai: 7, mulaiKlasik: 7,
  gol: 9, golSamakan: 9, golUnggulJauh: 9, bunuhDiri: 9, menang: 10, seri: 10,
}
const MIN_GAP = { 1: 7, 2: 4.5, 3: 2.2 }
const STREAK_TIME = 9

/** Memilih kalimat dari kejadian permainan, lalu menampilkannya sebagai teks dan suara. */
export class Commentator {
  mode = 'suara'
  bags = {}
  sinceLine = 99
  remaining = 0
  current = 0
  streaks = new Map()
  announced = new Set()
  lastStriker = null

  constructor({ audio, onCaption, random = Math.random }) {
    this.onCaption = onCaption
    this.random = random
    this.voice = new SpeechVoice(audio)
  }

  setMode(mode) {
    this.mode = mode
    if (mode !== 'suara') this.voice.stop()
    if (mode === 'mati') this.clear()
  }

  reset() {
    this.clear()
    this.sinceLine = 99
    this.streaks.clear()
    this.announced.clear()
    this.lastStriker = null
  }

  clear() {
    this.voice.stop()
    this.remaining = 0
    this.current = 0
    this.onCaption(null)
  }

  /**
   * Mengambil kalimat secara acak tanpa mengulang sampai semua versi terpakai.
   * Jika nama pemain belum punya klip, dipilih kalimat tanpa nama, supaya komentator tidak salah sebut.
   */
  pick(key, data) {
    const hasClip = (index) => this.voice.has(fillLine(key, index, data).id)
    const all = LINES[key].map((_, index) => index)
    const spoken = this.mode === 'suara' ? all.filter(hasClip) : []
    const allowed = spoken.length ? spoken : all
    let choices = (this.bags[key] ?? []).filter((index) => allowed.includes(index))
    if (!choices.length) {
      this.bags[key] = all
      choices = allowed
    }
    const index = choices[Math.floor(this.random() * choices.length)]
    this.bags[key] = this.bags[key].filter((item) => item !== index)
    return index
  }

  say(key, data) {
    if (this.mode === 'mati') return
    const priority = PRIORITY[key]
    if (this.remaining > 0 && priority <= this.current) return
    if (this.sinceLine < (MIN_GAP[priority] ?? 0)) return
    const { id, text } = fillLine(key, this.pick(key, data), data)
    const spoken = this.mode === 'suara' ? this.voice.durationOf(id) : null
    this.current = priority
    this.remaining = Math.max(1.8, spoken ? spoken + 0.25 : text.length * 0.062)
    this.sinceLine = 0
    this.isSpeaking = Boolean(spoken)
    this.onCaption(text)
    if (spoken) this.voice.speak(id)
    else this.voice.stop()
  }

  get isTalking() {
    return this.remaining > 0 && this.isSpeaking
  }

  update(dt, sim) {
    this.sinceLine += dt
    if (this.remaining > 0) {
      this.remaining -= dt
      if (this.remaining <= 0) {
        this.current = 0
        this.onCaption(null)
      }
    }
    if (sim.phase !== 'playing') return
    this.announceTime(sim)
    const { owner } = sim
    if (!owner || this.remaining > 0) return
    const data = { n: displayName(owner), team: owner.team }
    const isDeep = owner.x * owner.direction > FIELD.halfLength * 0.4 && owner.role !== 'keeper'
    if (isDeep) this.say('serangan', data)
    else this.say('santai', data)
  }

  announceTime(sim) {
    for (const [key, seconds] of [['semenit', 60], ['sepuluh', 10]]) {
      if (sim.timeLeft > seconds || this.announced.has(key)) continue
      this.announced.add(key)
      this.say(key)
    }
  }

  handleEvent(event, sim) {
    const { type, robot } = event
    const n = robot && displayName(robot)
    switch (type) {
      case 'phase':
        return this.onPhase(event.phase, sim)
      case 'strike':
        if (event.kind !== 'save') this.lastStriker = robot
        return
      case 'goal':
        return this.onGoal(event.team, sim)
      case 'save':
        return event.speed > 10 && this.say('simpan', { n })
      case 'thunder':
        return this.say('petir', { n })
      case 'blocked':
        return sim.ball.charged > 0 && event.source === sim.ball.chargedBy && this.say('tahanPetir')
      case 'bounce':
        return event.surface === 'post' && event.speed > 6 && this.say('tiang')
      case 'tackle':
        return event.victim && this.say('tackle', { n })
      case 'knockout':
        return this.onKnockout(event)
    }
  }

  onPhase(phase, sim) {
    if (phase === 'countdown' && sim.score.A + sim.score.B === 0) this.say(sim.hasWeapons ? 'mulai' : 'mulaiKlasik')
    if (phase !== 'finished') return
    const { A, B } = sim.score
    if (A === B) this.say('seri')
    else this.say('menang', { team: A > B ? 'A' : 'B' })
  }

  onGoal(team, sim) {
    const striker = this.lastStriker
    const data = { n: displayName(striker ?? sim.robots.find((robot) => robot.team === team && robot.slot === 1)), team }
    const lead = Math.abs(sim.score.A - sim.score.B)
    if (striker && striker.team !== team) this.say('bunuhDiri')
    else if (lead === 0) this.say('golSamakan')
    else if (lead >= 3) this.say('golUnggulJauh', data)
    else this.say('gol', data)
  }

  onKnockout({ robot, source }) {
    if (!source) return
    const now = performance.now() / 1000
    const recent = (this.streaks.get(source) ?? []).filter((time) => now - time < STREAK_TIME)
    recent.push(now)
    this.streaks.set(source, recent)
    const data = { n: displayName(source), l: displayName(robot) }
    if (robot.role === 'keeper') this.say('tumbangKiper', data)
    else if (recent.length >= 3) this.say('beruntun', data)
    else this.say('tumbang', data)
  }
}
