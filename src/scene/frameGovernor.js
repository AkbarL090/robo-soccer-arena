const TARGET_FPS = 52
const STEPS = [1, 0.85, 0.7, 0.55, 0.42]
const SAMPLE_TIME = 1.5
const WARMUP = 2
const MIN_GAIN = 1.08

/**
 * Memilih resolusi berdasarkan FPS nyata. Jika penurunan resolusi tidak menaikkan FPS,
 * penyebabnya bukan jumlah piksel, jadi resolusi sebelumnya dikembalikan.
 */
export class FrameGovernor {
  step = 0
  time = -WARMUP
  frames = 0
  lastFps = 0
  settled = false

  constructor(baseDpr) {
    this.baseDpr = baseDpr
  }

  sample(delta) {
    // Jeda panjang berarti tab sempat tidak aktif, bukan perangkat lambat.
    if (this.settled || delta > 1) return null
    this.time += delta
    if (this.time < 0) return null
    this.frames++
    if (this.time < SAMPLE_TIME) return null
    const fps = this.frames / this.time
    this.time = 0
    this.frames = 0

    if (this.lastFps && fps < this.lastFps * MIN_GAIN) {
      this.step--
      this.settled = true
      return this.dpr
    }
    if (fps >= TARGET_FPS) {
      this.lastFps = 0
      return null
    }
    if (this.step === STEPS.length - 1) {
      this.settled = true
      return null
    }
    this.lastFps = fps
    this.step++
    return this.dpr
  }

  get dpr() {
    return this.baseDpr * STEPS[this.step]
  }
}
