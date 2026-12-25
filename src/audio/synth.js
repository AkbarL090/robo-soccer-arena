/**
 * Semua suara dibuat dari osilator dan derau, tanpa file audio.
 * Setiap fungsi memainkan satu suara ke node `out`, mulai dari waktu `at`.
 */

export function createNoise(ctx, seconds = 3) {
  const buffer = ctx.createBuffer(1, Math.floor(ctx.sampleRate * seconds), ctx.sampleRate)
  const data = buffer.getChannelData(0)
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
  return buffer
}

/** Selubung volume: naik cepat, lalu meluruh sampai senyap. */
function envelope(ctx, out, at, { peak, attack = 0.002, hold = 0, decay }) {
  const gain = ctx.createGain()
  gain.gain.setValueAtTime(0.0001, at)
  gain.gain.exponentialRampToValueAtTime(Math.max(peak, 0.0002), at + attack)
  if (hold) gain.gain.setValueAtTime(peak, at + attack + hold)
  gain.gain.exponentialRampToValueAtTime(0.0001, at + attack + hold + decay)
  gain.connect(out)
  return { gain, end: at + attack + hold + decay }
}

function tone(ctx, out, at, { type = 'sine', from, to = from, glide = 0.1, detune = 0, ...shape }) {
  const { gain, end } = envelope(ctx, out, at, shape)
  const oscillator = ctx.createOscillator()
  oscillator.type = type
  oscillator.detune.value = detune
  oscillator.frequency.setValueAtTime(from, at)
  if (to !== from) oscillator.frequency.exponentialRampToValueAtTime(to, at + glide)
  oscillator.connect(gain)
  oscillator.start(at)
  oscillator.stop(end + 0.02)
  return oscillator
}

function burst(ctx, noise, out, at, { filter = 'bandpass', frequency, to = frequency, q = 1, ...shape }) {
  const { gain, end } = envelope(ctx, out, at, shape)
  const source = ctx.createBufferSource()
  source.buffer = noise
  source.loop = true
  const biquad = ctx.createBiquadFilter()
  biquad.type = filter
  biquad.Q.value = q
  biquad.frequency.setValueAtTime(frequency, at)
  if (to !== frequency) biquad.frequency.exponentialRampToValueAtTime(to, end)
  source.connect(biquad).connect(gain)
  source.start(at, Math.random() * 2)
  source.stop(end + 0.02)
}

/** power 0 sampai 1 */
export function kick(ctx, noise, out, at, power) {
  tone(ctx, out, at, { from: 170 + power * 40, to: 48, glide: 0.11, peak: 0.35 + power * 0.55, decay: 0.16 + power * 0.08 })
  burst(ctx, noise, out, at, { frequency: 1500 + power * 1300, q: 0.8, peak: 0.12 + power * 0.3, decay: 0.05 })
  if (power > 0.55) burst(ctx, noise, out, at + 0.02, { frequency: 700, to: 260, q: 0.9, peak: power * 0.22, attack: 0.03, decay: 0.28 })
}

export function board(ctx, noise, out, at, power) {
  tone(ctx, out, at, { type: 'triangle', from: 190, to: 95, glide: 0.08, peak: 0.2 + power * 0.4, decay: 0.16 })
  burst(ctx, noise, out, at, { frequency: 620, q: 1.4, peak: 0.12 + power * 0.25, decay: 0.09 })
}

/** Tiang gawang: nada logam yang tidak selaras, seperti pipa yang dipukul. */
export function post(ctx, noise, out, at, power) {
  const partials = [[523, 0.3, 0.9], [1391, 0.2, 0.6], [2648, 0.12, 0.38], [4207, 0.07, 0.22]]
  for (const [frequency, peak, decay] of partials) {
    tone(ctx, out, at, { from: frequency, peak: peak * (0.5 + power * 0.6), decay })
  }
  burst(ctx, noise, out, at, { frequency: 3000, q: 0.7, peak: 0.25, decay: 0.03 })
}

export function net(ctx, noise, out, at) {
  burst(ctx, noise, out, at, { frequency: 3200, to: 900, q: 0.6, peak: 0.3, attack: 0.015, decay: 0.32 })
}

export function floor(ctx, noise, out, at, power) {
  tone(ctx, out, at, { from: 120, to: 60, glide: 0.06, peak: 0.12 + power * 0.25, decay: 0.09 })
}

export function clank(ctx, noise, out, at, power) {
  for (const [frequency, peak, decay] of [[312, 0.28, 0.2], [847, 0.2, 0.16], [1980, 0.12, 0.1]]) {
    tone(ctx, out, at, { type: 'triangle', from: frequency, peak: peak * (0.5 + power * 0.5), decay })
  }
  burst(ctx, noise, out, at, { frequency: 2200, q: 0.7, peak: 0.3 * power, decay: 0.07 })
}

/** Langkah robot: ketukan telapak ditambah dengung servo pendek. */
export function step(ctx, noise, out, at, power) {
  burst(ctx, noise, out, at, { filter: 'lowpass', frequency: 420, q: 0.8, peak: 0.3 + power * 0.25, decay: 0.05 })
  const pitch = 480 + Math.random() * 160 + power * 220
  tone(ctx, out, at, { type: 'sawtooth', from: pitch, to: pitch * 1.35, glide: 0.07, peak: 0.03 + power * 0.025, attack: 0.012, decay: 0.07 })
}

/** Peluit wasit: dua nada tinggi yang bergetar. */
export function whistle(ctx, noise, out, at, length) {
  const trill = ctx.createOscillator()
  const depth = ctx.createGain()
  trill.frequency.value = 34
  depth.gain.value = 130
  trill.connect(depth)
  for (const frequency of [2780, 2960]) {
    const voice = tone(ctx, out, at, { from: frequency, peak: 0.13, attack: 0.02, hold: length, decay: 0.07 })
    depth.connect(voice.frequency)
  }
  burst(ctx, noise, out, at, { frequency: 2900, q: 4, peak: 0.1, attack: 0.02, hold: length, decay: 0.06 })
  trill.start(at)
  trill.stop(at + length + 0.15)
}

export function beep(ctx, noise, out, at, high) {
  tone(ctx, out, at, { type: 'square', from: high ? 1046 : 523, peak: 0.07, attack: 0.004, hold: high ? 0.22 : 0.07, decay: 0.08 })
}

export function click(ctx, noise, out, at) {
  tone(ctx, out, at, { type: 'triangle', from: 760, to: 520, glide: 0.04, peak: 0.12, decay: 0.05 })
}

/** Klakson gol. */
export function horn(ctx, noise, out, at) {
  const soft = ctx.createBiquadFilter()
  soft.type = 'lowpass'
  soft.frequency.value = 1300
  soft.connect(out)
  for (const frequency of [155.6, 196, 233.1]) {
    for (const detune of [-7, 6]) {
      tone(ctx, soft, at, { type: 'sawtooth', from: frequency, detune, peak: 0.07, attack: 0.05, hold: 1.1, decay: 0.35 })
    }
  }
}

/**
 * Paduan suara penonton. Banyak suara serak melewati dua penyaring vokal,
 * `vowel` menentukan apakah terdengar seperti "aaa" atau "ooo".
 */
function voices(ctx, noise, out, at, { count, base, bend, vowel, peak, attack, hold, decay }) {
  const throat = vowel.map(([frequency, level]) => {
    const filter = ctx.createBiquadFilter()
    filter.type = 'bandpass'
    filter.frequency.value = frequency
    filter.Q.value = 3.5
    const gain = ctx.createGain()
    gain.gain.value = level
    filter.connect(gain).connect(out)
    return filter
  })
  for (let i = 0; i < count; i++) {
    const start = at + Math.random() * 0.18
    const pitch = base * (0.7 + Math.random() * 1.1)
    const length = hold * (0.7 + Math.random() * 0.5)
    const bus = ctx.createGain()
    throat.forEach((filter) => bus.connect(filter))
    tone(ctx, bus, start, {
      type: 'sawtooth', from: pitch, to: pitch * bend, glide: attack + length, detune: Math.random() * 40 - 20,
      peak: peak / Math.sqrt(count), attack, hold: length, decay,
    })
  }
}

export function cheer(ctx, noise, out, at, power) {
  voices(ctx, noise, out, at, {
    count: 22, base: 270, bend: 1.12, vowel: [[780, 1], [1250, 0.7], [2600, 0.25]],
    peak: 0.9 * power, attack: 0.16, hold: 1.5, decay: 1.6,
  })
  burst(ctx, noise, out, at, { frequency: 1100, to: 800, q: 0.5, peak: 0.42 * power, attack: 0.2, hold: 1.8, decay: 2.2 })
}

export function gasp(ctx, noise, out, at, power) {
  voices(ctx, noise, out, at, {
    count: 14, base: 230, bend: 0.72, vowel: [[430, 1], [820, 0.55]],
    peak: 0.7 * power, attack: 0.09, hold: 0.35, decay: 0.55,
  })
  burst(ctx, noise, out, at, { frequency: 520, q: 0.7, peak: 0.18 * power, attack: 0.1, hold: 0.25, decay: 0.6 })
}

export function whoosh(ctx, noise, out, at) {
  burst(ctx, noise, out, at, { frequency: 300, to: 2400, q: 1.1, peak: 0.9, attack: 0.16, decay: 0.22 })
}

/** Gemuruh latar yang terus berbunyi. Mengembalikan pengatur keramaian. */
export function ambience(ctx, noise, out) {
  const source = ctx.createBufferSource()
  source.buffer = noise
  source.loop = true
  const gain = ctx.createGain()
  gain.gain.value = 0
  const bands = [[320, 0.7, 0.5], [780, 0.9, 0.55], [1500, 0.8, 0.16]].map(([frequency, q, level], index) => {
    const filter = ctx.createBiquadFilter()
    filter.type = 'bandpass'
    filter.frequency.value = frequency
    filter.Q.value = q
    const band = ctx.createGain()
    band.gain.value = level
    // Naik turun pelan dengan irama berbeda, supaya tidak terdengar seperti derau tetap.
    const sway = ctx.createOscillator()
    const depth = ctx.createGain()
    sway.frequency.value = 0.13 + index * 0.09
    depth.gain.value = level * 0.35
    sway.connect(depth).connect(band.gain)
    sway.start()
    source.connect(filter).connect(band).connect(gain)
    return filter
  })
  gain.connect(out)
  source.start()
  return {
    setLevel(level, time) {
      gain.gain.setTargetAtTime(0.045 + level * 0.2, ctx.currentTime, time)
      bands[1].frequency.setTargetAtTime(720 + level * 420, ctx.currentTime, time)
    },
  }
}

// ---------- Senjata dan skill ----------

export function pulse(ctx, noise, out, at) {
  const pitch = 1250 + Math.random() * 180
  tone(ctx, out, at, { type: 'square', from: pitch, to: 260, glide: 0.07, peak: 0.13, decay: 0.07 })
  burst(ctx, noise, out, at, { frequency: 3400, q: 0.8, peak: 0.12, decay: 0.035 })
}

/** Letupan senapan: sentakan rendah, letupan tajam, lalu gema pendek. */
function shot(ctx, noise, out, at, { low, crack, peak, tail, decay }) {
  const wobble = 0.94 + Math.random() * 0.12
  tone(ctx, out, at, { from: low * wobble, to: 46, glide: 0.06, peak: peak * 0.9, decay: 0.07 })
  burst(ctx, noise, out, at, { frequency: crack * wobble, to: crack * 0.35, q: 0.6, peak, attack: 0.001, decay: 0.05 })
  burst(ctx, noise, out, at + 0.012, { filter: 'lowpass', frequency: 1500, to: 220, q: 0.5, peak: tail, attack: 0.01, decay })
}

export const rifle = (ctx, noise, out, at) => shot(ctx, noise, out, at, { low: 190, crack: 1900, peak: 0.42, tail: 0.2, decay: 0.2 })
export const carbine = (ctx, noise, out, at) => shot(ctx, noise, out, at, { low: 230, crack: 2900, peak: 0.36, tail: 0.14, decay: 0.15 })
export const smg = (ctx, noise, out, at) => shot(ctx, noise, out, at, { low: 280, crack: 3300, peak: 0.24, tail: 0.07, decay: 0.08 })
export const machineGun = (ctx, noise, out, at) => shot(ctx, noise, out, at, { low: 150, crack: 1500, peak: 0.36, tail: 0.16, decay: 0.14 })

/** Bunyi kokang: dua ketukan logam. */
function rack(ctx, noise, out, at) {
  burst(ctx, noise, out, at, { frequency: 2300, q: 3, peak: 0.16, decay: 0.045 })
  burst(ctx, noise, out, at + 0.13, { frequency: 1700, q: 3, peak: 0.18, decay: 0.055 })
}

export function shotgun(ctx, noise, out, at) {
  shot(ctx, noise, out, at, { low: 130, crack: 1100, peak: 0.62, tail: 0.36, decay: 0.32 })
  rack(ctx, noise, out, at + 0.36)
}

export function sniper(ctx, noise, out, at) {
  shot(ctx, noise, out, at, { low: 160, crack: 2400, peak: 0.66, tail: 0.34, decay: 0.7 })
  rack(ctx, noise, out, at + 0.55)
}

export function rocket(ctx, noise, out, at) {
  tone(ctx, out, at, { from: 160, to: 50, glide: 0.2, peak: 0.45, decay: 0.24 })
  burst(ctx, noise, out, at, { frequency: 500, to: 1900, q: 0.6, peak: 0.5, attack: 0.02, decay: 0.55 })
}

export function cannon(ctx, noise, out, at) {
  tone(ctx, out, at, { from: 210, to: 42, glide: 0.18, peak: 0.6, decay: 0.26 })
  burst(ctx, noise, out, at, { filter: 'lowpass', frequency: 1300, to: 240, q: 0.7, peak: 0.45, decay: 0.2 })
}

export function explosion(ctx, noise, out, at) {
  tone(ctx, out, at, { from: 120, to: 30, glide: 0.3, peak: 0.75, decay: 0.45 })
  burst(ctx, noise, out, at, { filter: 'lowpass', frequency: 2600, to: 160, q: 0.5, peak: 0.7, decay: 0.5 })
}

export function hook(ctx, noise, out, at) {
  tone(ctx, out, at, { type: 'sawtooth', from: 190, to: 880, glide: 0.2, peak: 0.16, attack: 0.01, decay: 0.24 })
  tone(ctx, out, at, { from: 380, to: 1760, glide: 0.2, peak: 0.1, attack: 0.01, decay: 0.24 })
}

export function impact(ctx, noise, out, at) {
  burst(ctx, noise, out, at, { frequency: 1900, q: 1.2, peak: 0.24, decay: 0.05 })
}

/** Bunyi kecil di telinga pemain saat tembakannya mengenai lawan. */
export function hitMark(ctx, noise, out, at) {
  tone(ctx, out, at, { type: 'triangle', from: 1750, peak: 0.1, decay: 0.05 })
}

export function powerDown(ctx, noise, out, at) {
  tone(ctx, out, at, { type: 'sawtooth', from: 620, to: 45, glide: 0.75, peak: 0.24, attack: 0.01, hold: 0.35, decay: 0.45 })
  burst(ctx, noise, out, at, { frequency: 2600, to: 400, q: 0.8, peak: 0.25, decay: 0.3 })
}

export function powerUp(ctx, noise, out, at) {
  for (const [index, frequency] of [392, 523, 784].entries()) {
    tone(ctx, out, at + index * 0.08, { type: 'triangle', from: frequency, peak: 0.16, attack: 0.01, decay: 0.16 })
  }
}

export function shieldUp(ctx, noise, out, at) {
  tone(ctx, out, at, { from: 240, to: 720, glide: 0.25, peak: 0.24, attack: 0.03, decay: 0.4 })
  tone(ctx, out, at, { from: 363, to: 1085, glide: 0.25, peak: 0.12, attack: 0.03, decay: 0.4 })
}

export function shieldHit(ctx, noise, out, at) {
  tone(ctx, out, at, { from: 1420, to: 900, glide: 0.08, peak: 0.16, decay: 0.14 })
}

export function thunder(ctx, noise, out, at) {
  burst(ctx, noise, out, at, { frequency: 5200, to: 700, q: 0.6, peak: 0.7, decay: 0.22 })
  tone(ctx, out, at, { type: 'sawtooth', from: 95, to: 34, glide: 0.4, peak: 0.5, decay: 0.6 })
  burst(ctx, noise, out, at + 0.09, { filter: 'lowpass', frequency: 900, to: 120, q: 0.6, peak: 0.55, decay: 0.7 })
}

export function charge(ctx, noise, out, at) {
  tone(ctx, out, at, { type: 'sawtooth', from: 130, to: 1050, glide: 0.4, peak: 0.12, attack: 0.05, hold: 0.25, decay: 0.15 })
}

export function empty(ctx, noise, out, at) {
  tone(ctx, out, at, { type: 'square', from: 300, to: 180, glide: 0.05, peak: 0.05, decay: 0.05 })
}
