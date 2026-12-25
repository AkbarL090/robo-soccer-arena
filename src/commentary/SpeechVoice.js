const FOLDER = '/voice'
// Rata-rata kerasnya setiap klip disamakan, supaya kalimat santai tidak tenggelam.
const TARGET_LEVEL = 0.16

function levelOf(buffer) {
  const data = buffer.getChannelData(0)
  let sum = 0
  let count = 0
  for (let i = 0; i < data.length; i += 4) {
    if (Math.abs(data[i]) < 0.01) continue
    sum += data[i] * data[i]
    count++
  }
  return count ? Math.sqrt(sum / count) : TARGET_LEVEL
}

/**
 * Memutar klip suara komentator yang sudah dibuat dengan "npm run voice".
 * Klip dimainkan lewat mesin suara game, jadi volumenya ikut pengaturan.
 */
export class SpeechVoice {
  manifest = null
  files = new Map()
  source = null
  turn = 0

  constructor(audio) {
    this.audio = audio
  }

  /** Mengembalikan nama layanan pembuat suara, atau null jika klip belum ada. */
  async load() {
    try {
      const response = await fetch(`${FOLDER}/manifest.json`)
      // Server pengembangan bisa membalas halaman HTML untuk berkas yang tidak ada.
      if (!response.ok || !response.headers.get('content-type')?.includes('json')) return null
      const manifest = await response.json()
      if (!manifest.clips || !Object.keys(manifest.clips).length) return null
      this.manifest = manifest
      return manifest.provider
    } catch {
      return null
    }
  }

  get isAvailable() {
    return Boolean(this.manifest)
  }

  has(id) {
    return Boolean(this.manifest?.clips[id])
  }

  durationOf(id) {
    return this.manifest?.clips[id]?.duration ?? null
  }

  /** Diunduh saat laga dimulai, supaya komentar pertama tidak terlambat. */
  async preload() {
    if (!this.manifest || this.isLoading) return
    this.isLoading = true
    const ids = Object.keys(this.manifest.clips)
    const next = async () => {
      while (ids.length) await this.fetchClip(ids.shift()).catch(() => {})
    }
    await Promise.all(Array.from({ length: 6 }, next))
  }

  fetchClip(id) {
    if (!this.files.has(id)) {
      const request = fetch(`${FOLDER}/${this.manifest.clips[id].file}`).then((response) => {
        if (!response.ok) throw new Error(`Klip ${id} tidak ditemukan`)
        return response.arrayBuffer()
      })
      request.catch(() => this.files.delete(id))
      this.files.set(id, request)
    }
    return this.files.get(id)
  }

  async speak(id) {
    this.stop()
    const { ctx } = this.audio
    if (!this.has(id) || !this.audio.isReady) return
    const turn = ++this.turn
    try {
      const data = await this.fetchClip(id)
      const buffer = await ctx.decodeAudioData(data.slice(0))
      // Kalimat lain mungkin sudah menggantikannya selagi klip disiapkan.
      if (turn !== this.turn) return
      this.source = ctx.createBufferSource()
      this.source.buffer = buffer
      const even = ctx.createGain()
      even.gain.value = Math.min(3, Math.max(0.4, TARGET_LEVEL / levelOf(buffer)))
      this.source.connect(even).connect(this.audio.voiceBus)
      this.source.start()
    } catch {
      // Tanpa klip, komentar tetap tampil sebagai teks.
    }
  }

  stop() {
    this.turn++
    this.source?.stop()
    this.source = null
  }
}
