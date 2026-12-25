# Membuat suara komentator

Suara dibuat sekali di laptopmu, lalu disimpan sebagai klip di `public/voice/`. Pemain tidak pernah memakai kunci atau kuotamu. Semuanya 124 klip, sekitar 5.600 huruf. Paket gratis ElevenLabs memberi 10.000 kredit per bulan.

## 1. Buat suara komentator Indonesia

Suara bawaan ElevenLabs adalah penutur bahasa Inggris, jadi terdengar kaku dan berlogat asing. Buat suara sendiri dengan Voice Design, tersedia di paket gratis:

1. Di elevenlabs.io, buka **Voice Creation**, lalu pilih **Voice Design**.
2. Tempel deskripsi ini:

```
A native Indonesian male football commentator from Jakarta, late 30s, speaking Bahasa Indonesia with a natural Indonesian accent. Extremely energetic, loud, fast and slightly hoarse, like a live TV match. Strongly rolled R, stretches vowels when shouting goal, playful and dramatic. Close microphone, clean broadcast quality.
```

3. Tempel teks contoh ini:

```
[excited] Raka bawa bola, Raka maju, lewati satu, lewati dua! [shouting] Tembak... GOOOOOL! GOL, GOL, GOL! Aduh, aduh, aduh! Cantik sekali golnya, Bung! [laughing] Kipernya cuma bisa bengong!
```

4. Dengarkan pilihan yang muncul. Ulangi sampai ada yang cocok, lalu simpan, misalnya dengan nama `Komentator Bung`.

Setiap percobaan memakai kredit, jadi sisakan sekitar 6.500 untuk membuat semua klip dan contohnya.

## 2. Buat klipnya

Isi `ELEVENLABS_API_KEY` di `.env.local` (salin dari `.env.example` jika belum ada). Kuncinya perlu izin **Text to Speech** dan **Voices (Read)**. Jangan pernah mengirim kunci lewat chat.

```bash
node scripts/generate-voice.mjs --sample
```

Perintah ini membuat 5 contoh di `public/voice/`. Suara buatanmu yang terbaru dipilih otomatis. Jika sudah cocok:

```bash
node scripts/generate-voice.mjs
```

Muat ulang game, dan pastikan **Pengaturan > Komentar** memilih **Suara**. Jika terputus, jalankan perintah yang sama lagi. Klip yang sudah jadi dilewati.

| Kebutuhan | Tambahan perintah |
|---|---|
| Melihat semua suara di akun | `--list` |
| Memilih suara tertentu | `--voice ID_SUARA` |
| Memakai model lain | `--model eleven_v3` |
| Membuat ulang semua klip | `--redo` |

## Menyebut nama pemain

Saat main bareng, komentator memakai nama yang diketik pemain, asalkan klip untuk nama itu sudah dibuat:

```bash
node scripts/generate-voice.mjs --names "Akbar, Rizky, Dimas"
```

Setiap nama menambah 8 klip, sekitar 330 kredit. Tulis nama sama seperti yang akan diketik di game (huruf besar atau kecil bebas). Nama yang belum punya klip tidak salah disebut: komentator memilih kalimat tanpa nama, dan namanya tetap tampil di atas robot.

Jalankan `npm run build` dan pasang ulang ke internet setelah menambah nama.

## Mengubah kalimat

Kalimat ada di `src/commentary/lines.js`. Tulisan dalam `[kurung siku]` adalah arahan gaya, misalnya `[shouting]`, `[laughing]`, atau `[tense]`, dan tidak tampil di layar. Huruf besar memberi tekanan, titik tiga memberi jeda. Setelah mengubahnya, jalankan lagi skrip. Hanya kalimat yang berubah yang dibuat ulang.

## Memakai Google Gemini

Isi `GEMINI_API_KEY`, lalu tambahkan `--provider gemini`. Jatah gratisnya per hari sangat kecil, jadi bisa perlu berhari-hari. Klipnya berupa WAV, total sekitar 15 MB.

Paket gratis ElevenLabs tidak untuk komersial dan nama elevenlabs.io harus dicantumkan. Game menampilkannya otomatis di menu.
