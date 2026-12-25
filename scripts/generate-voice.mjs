/**
 * Membuat klip suara komentator dengan ElevenLabs atau Google Gemini.
 *
 *   node scripts/generate-voice.mjs                     memakai kunci yang ada di .env.local
 *   node scripts/generate-voice.mjs --list              menampilkan suara di akun ElevenLabs
 *   node scripts/generate-voice.mjs --voice <id>        memilih suara
 *   node scripts/generate-voice.mjs --sample            membuat 5 contoh dulu untuk didengar
 *   node scripts/generate-voice.mjs --names "Akbar, Rizky"   menambah klip yang menyebut nama pemain
 *   node scripts/generate-voice.mjs --provider gemini   memilih layanan
 *   node scripts/generate-voice.mjs --redo              membuat ulang semua klip
 *
 * Klip yang sudah ada dilewati, jadi perintah ini aman diulang jika terputus atau kena batas kuota.
 */
import { Buffer } from 'node:buffer'
import { existsSync } from 'node:fs'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import process from 'node:process'
import { fileURLToPath } from 'node:url'
import { parseArgs } from 'node:util'
import { listClips } from '../src/commentary/clips.js'

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
const SAMPLES = ['santai-1-bima', 'gol-1-raka', 'gol-3', 'simpan-1-garda', 'bunuhDiri-2']
const wait = (time) => new Promise((resolve) => setTimeout(resolve, time))

class StopError extends Error {}
class RequestError extends Error {}

async function loadEnv() {
  const file = path.join(ROOT, '.env.local')
  if (!existsSync(file)) return
  for (const line of (await readFile(file, 'utf8')).split(/\r?\n/)) {
    const match = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/)
    if (match && !process.env[match[1]]) process.env[match[1]] = match[2].replace(/^(['"])(.*)\1$/, '$2')
  }
}

/** Mengirim permintaan, dan mencoba lagi jika layanan sedang sibuk. */
async function request(url, options, attempt = 1) {
  const response = await fetch(url, options)
  if (response.ok) return response
  const text = (await response.text()).slice(0, 400)
  const busy = response.status === 429 || response.status >= 500
  if (busy && attempt < 4) {
    const seconds = Number(response.headers.get('retry-after')) || attempt * 20
    console.log(`  layanan sibuk (${response.status}), menunggu ${seconds} detik`)
    await wait(Math.min(seconds, 70) * 1000)
    return request(url, options, attempt + 1)
  }
  if (/quota/i.test(text)) throw new StopError('Kuota bulan ini habis. Jalankan lagi setelah kuota terisi, klip yang sudah jadi tidak dibuat ulang.')
  if ([400, 403, 422].includes(response.status) && /model|language|tier|plan/i.test(text)) throw new RequestError(text)
  if (response.status === 401 || response.status === 403) throw new StopError(`Kunci API ditolak (${response.status}). ${text}`)
  if (response.status === 429) throw new StopError(`Kuota habis. Jalankan lagi nanti, klip yang sudah jadi tidak dibuat ulang. ${text}`)
  throw new StopError(`Layanan membalas ${response.status}. ${text}`)
}

// ---------- ElevenLabs ----------

const PREFERRED = ['charlie', 'liam', 'callum', 'daniel', 'george']
// Dipakai jika model utama tidak tersedia di paket akun.
const SPARE_MODEL = 'eleven_v3'
// Suara buatan sendiri lewat Voice Design selalu didahulukan daripada suara bawaan.
const isDesigned = ({ category }) => category === 'generated'

const elevenlabs = {
  key: 'ELEVENLABS_API_KEY',
  base: process.env.ELEVENLABS_URL ?? 'https://api.elevenlabs.io',
  extension: 'mp3',
  pause: 250,

  async voices(key) {
    const response = await request(`${this.base}/v1/voices`, { headers: { 'xi-api-key': key } })
    return (await response.json()).voices ?? []
  },

  async prepare(key, options) {
    this.model = options.model ?? 'eleven_v4'
    if (options.voice) return options.voice
    const voices = await this.voices(key)
    if (!voices.length) throw new StopError('Akun ini belum punya suara. Tambahkan satu di elevenlabs.io, bagian Voices.')
    const designed = voices.filter(isDesigned).sort((a, b) => (b.created_at_unix ?? 0) - (a.created_at_unix ?? 0))[0]
    const choice = designed ?? PREFERRED.map((name) => voices.find((voice) => voice.name.toLowerCase().startsWith(name))).find(Boolean) ?? voices[0]
    console.log(`Suara dipilih otomatis: ${choice.name}. Ganti dengan --voice <id>, daftarnya lewat --list.`)
    if (!designed) console.log('Suara bawaan bukan penutur Indonesia. Agar logatnya pas, buat suara sendiri dulu. Caranya ada di docs/SUARA_KOMENTATOR.md.')
    return choice.voice_id
  },

  async speak(key, voice, clip) {
    try {
      return await this.send(key, voice, clip)
    } catch (error) {
      if (!(error instanceof RequestError)) throw error
      if (this.hasLanguage && /language/i.test(error.message)) this.hasLanguage = false
      else if (this.model !== SPARE_MODEL) this.model = SPARE_MODEL
      else if (this.hasLanguage) this.hasLanguage = false
      else throw new StopError(`ElevenLabs menolak permintaan. ${error.message}`)
      console.log(`  mencoba lagi dengan ${this.model}${this.hasLanguage ? '' : ' tanpa kode bahasa'}. Alasan: ${error.message.slice(0, 160)}`)
      return this.speak(key, voice, clip)
    }
  },

  hasLanguage: true,

  async send(key, voice, { text, script, mood }) {
    const isExpressive = /v[34]/.test(this.model)
    // Makin rendah stability, makin bebas emosinya.
    const settings = isExpressive ? { stability: mood === 'santai' ? 0.5 : 0 } : { stability: mood === 'heboh' ? 0.25 : 0.45, similarity_boost: 0.75, style: mood === 'heboh' ? 0.7 : 0.35 }
    const response = await request(`${this.base}/v1/text-to-speech/${encodeURIComponent(voice)}?output_format=mp3_44100_64`, {
      method: 'POST',
      headers: { 'xi-api-key': key, 'content-type': 'application/json' },
      body: JSON.stringify({ text: isExpressive ? script : text, model_id: this.model, voice_settings: settings, ...(this.hasLanguage && { language_code: 'id' }) }),
    })
    return Buffer.from(await response.arrayBuffer())
  },

  duration: (audio) => (audio.length * 8) / 64000,
}

// ---------- Google Gemini ----------

const GEMINI_STYLES = {
  santai: 'Komentator sepak bola Indonesia di televisi, tempo cepat, hangat, dan percaya diri.',
  semangat: 'Komentator sepak bola Indonesia yang bersemangat, tempo cepat, suara mulai meninggi.',
  heboh: 'Komentator sepak bola Indonesia yang berteriak heboh saat momen puncak, sangat antusias, suara tinggi dan lantang.',
}

const gemini = {
  key: 'GEMINI_API_KEY',
  base: process.env.GEMINI_URL ?? 'https://generativelanguage.googleapis.com',
  extension: 'wav',
  // Batas gratis hanya beberapa permintaan per menit.
  pause: 21000,

  async prepare(key, options) {
    this.model = options.model ?? 'gemini-3.8-flash-tts'
    return options.voice ?? 'Fenrir'
  },

  async speak(key, voice, { text, mood }) {
    const response = await request(`${this.base}/v1beta/models/${encodeURIComponent(this.model)}:generateContent`, {
      method: 'POST',
      headers: { 'x-goog-api-key': key, 'content-type': 'application/json' },
      body: JSON.stringify({
        contents: [{ role: 'user', parts: [{ text, speech_metadata: { style: GEMINI_STYLES[mood] } }] }],
        generationConfig: { responseModalities: ['AUDIO'], speechConfig: { voiceConfig: { voice } } },
      }),
    })
    const data = (await response.json()).candidates?.[0]?.content?.parts?.find((part) => part.inlineData)?.inlineData?.data
    if (!data) throw new Error('jawaban tidak berisi audio')
    return Buffer.from(data, 'base64')
  },

  // Byte per detik tertulis di kepala berkas WAV.
  duration: (audio) => (audio.toString('latin1', 0, 4) === 'RIFF' ? (audio.length - 44) / audio.readUInt32LE(28) : audio.length / 48000),
}

const PROVIDERS = { elevenlabs, gemini }

// ---------- Alur utama ----------

async function main() {
  const { values: options } = parseArgs({
    options: {
      provider: { type: 'string' },
      voice: { type: 'string' },
      model: { type: 'string' },
      list: { type: 'boolean' },
      sample: { type: 'boolean' },
      redo: { type: 'boolean' },
      names: { type: 'string' },
      out: { type: 'string' },
    },
  })
  await loadEnv()
  const name = options.provider ?? Object.keys(PROVIDERS).find((id) => process.env[PROVIDERS[id].key]) ?? 'elevenlabs'
  const provider = PROVIDERS[name]
  if (!provider) throw new StopError('Layanan yang tersedia: elevenlabs, gemini.')
  const key = process.env[provider.key]
  if (!key) throw new StopError(`${provider.key} belum diisi di .env.local. Contohnya ada di .env.example.`)

  if (options.list) {
    if (!provider.voices) throw new StopError('Pilihan suara Gemini antara lain: Fenrir, Puck, Charon, Orus, Sadachbia.')
    for (const voice of await provider.voices(key)) console.log(`${voice.voice_id}  ${voice.name}${isDesigned(voice) ? '  (buatanmu)' : ''}  ${Object.values(voice.labels ?? {}).join(', ')}`)
    return
  }

  const folder = path.resolve(ROOT, options.out ?? 'public/voice')
  const manifestFile = path.join(folder, 'manifest.json')
  const voice = await provider.prepare(key, options)
  await mkdir(folder, { recursive: true })
  const old = existsSync(manifestFile) ? JSON.parse(await readFile(manifestFile, 'utf8')) : null
  // Mencampur dua suara dalam satu laga terdengar janggal, jadi klip lama dibuat ulang.
  const request = `${voice}/${provider.model}`
  const isSame = old && old.provider === name && old.request === request
  // Nama yang pernah ditambahkan diingat, supaya ikut diperbarui saat kalimatnya berubah.
  const added = (options.names ?? '').split(',').map((item) => item.trim()).filter(Boolean)
  const players = [...new Set([...(old?.players ?? []), ...added])]
  const manifest = { provider: name, request, players, clips: isSame && !options.redo ? old.clips : {} }

  const clips = listClips(players).filter(({ id }) => !options.sample || SAMPLES.includes(id))
  const isDone = ({ id, script }) => manifest.clips[id]?.script === script && existsSync(path.join(folder, manifest.clips[id].file))
  const todo = clips.filter((clip) => !isDone(clip))
  console.log(`${name}: ${clips.length - todo.length} klip sudah ada, ${todo.length} dibuat (${todo.reduce((sum, { script }) => sum + script.length, 0)} huruf).`)

  let failed = 0
  for (const [index, clip] of todo.entries()) {
    try {
      const audio = await provider.speak(key, voice, clip)
      const file = `${clip.id}.${provider.extension}`
      await writeFile(path.join(folder, file), audio)
      manifest.clips[clip.id] = { file, script: clip.script, duration: Math.round(provider.duration(audio) * 100) / 100 }
      await writeFile(manifestFile, JSON.stringify(manifest, null, 1))
      console.log(`${index + 1}/${todo.length}  ${clip.text}`)
    } catch (error) {
      if (error instanceof StopError || error instanceof RequestError) throw error
      failed++
      console.log(`${index + 1}/${todo.length}  GAGAL ${clip.id}: ${error.message}`)
    }
    if (index < todo.length - 1) await wait(Number(process.env.VOICE_PAUSE ?? provider.pause))
  }
  console.log(failed ? `Selesai, ${failed} klip gagal. Jalankan lagi untuk melengkapinya.` : 'Selesai. Muat ulang game untuk mendengarnya.')
}

main().catch((error) => {
  console.error(error instanceof StopError || error instanceof RequestError ? error.message : error)
  process.exitCode = 1
})
