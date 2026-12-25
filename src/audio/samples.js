const NAMES = ['peluit', 'peluit-panjang', 'sorak-1', 'sorak-2', 'pindah', 'pilih', 'kembali', 'mulai', 'buka', 'buka-langka', 'buka-epik']

/** Efek suara pendek dari berkas. Dimuat sekali setelah audio diizinkan browser. */
export class Samples {
  buffers = new Map()

  load(ctx) {
    this.ctx = ctx
    for (const name of NAMES) {
      fetch(`/sfx/${name}.mp3`)
        .then((response) => (response.ok ? response.arrayBuffer() : Promise.reject(new Error(name))))
        .then((data) => ctx.decodeAudioData(data))
        .then((buffer) => this.buffers.set(name, buffer))
        // Tanpa berkas, suara sintetis dipakai sebagai gantinya.
        .catch(() => {})
    }
  }

  /** Mengembalikan false jika berkasnya belum siap. */
  play(name, out, at, volume = 1, rate = 1) {
    const buffer = this.buffers.get(name)
    if (!buffer) return false
    const source = this.ctx.createBufferSource()
    source.buffer = buffer
    source.playbackRate.value = rate
    const gain = this.ctx.createGain()
    gain.gain.value = volume
    source.connect(gain).connect(out)
    source.start(at)
    return true
  }
}
