# Robo Soccer Arena 3D

[English](README.md) · **Bahasa Indonesia**

![Robo Soccer Arena: tim emas dan tim biru berhadapan di lingkaran tengah](public/og.jpg)

### [▶ Mainkan sekarang: robo-soccer-arena.web.app](https://robo-soccer-arena.web.app)

**Daftar isi:** [Tentang game](#tentang-game) · [Isi game](#isi-game) · [Lapangan](#lapangan) · [Cara main](#cara-main) · [Koleksi](#koleksi) · [Cara kerjanya](#cara-kerjanya) · [Isi repo](#isi-repo) · [Menjalankan sendiri](#menjalankan-sendiri) · [Status](#status) · [Kredit](#kredit)

## Tentang game

Robo Soccer Arena adalah game sepak bola 3D yang semua pemainnya robot humanoid. Dua tim berisi tiga atau lima robot bertanding selama tiga menit, dan tim dengan gol terbanyak menang.

Kamu mengendalikan satu robot dan bisa berpindah ke rekan satu tim. Robot lainnya digerakkan AI. Di mode senjata, robot juga punya baterai, satu dari sepuluh senjata, dan tiga skill, jadi serangan lawan bisa dihentikan dengan membuat robotnya mati beberapa detik. Mode Klasik tidak memakai semua itu.

Semuanya berjalan di browser, tanpa instalasi dan tanpa akun. Bisa dimainkan di laptop dengan keyboard dan di ponsel dengan kontrol sentuh.

![Robot Tim A mencetak gol di laga 5 lawan 5](docs/media/gameplay.webp)

| | |
|---|---|
| ![Menu utama dengan kedua tim berbaris](docs/media/menu.webp) | ![Mode senjata di Atap Kota, dua robot memakai perisai](docs/media/rooftop.webp) |
| Menu utama | Mode senjata di Atap Kota |
| ![Laga di Koloni Mars](docs/media/mars.webp) | ![Peti terbuka di layar koleksi](docs/media/chest.webp) |
| Koloni Mars, gravitasinya rendah sehingga bola melambung lama | Membuka peti untuk skin baru |

## Isi game

- **Dua mode.** Bola + senjata, atau Klasik tanpa senjata
- **3 lawan 3 atau 5 lawan 5.** Sendiri melawan AI, atau online sampai sepuluh orang
- **Lima lapangan.** Laju dan pantulan bolanya berbeda
- **Main bareng.** Bagikan kode lima karakter, kursi kosong diisi AI
- **Rekan dan lawan AI.** Tiga tingkat kesulitan
- **Tiga kamera.** Belakang, Mata robot, dan Siaran
- **Sepuluh senjata.** Pilih satu sebelum laga, lalu bawa sampai selesai
- **Koleksi.** 47 skin robot, bola, motif senjata, dan emote, dibuka dengan koin dari bermain. Hanya mengubah tampilan dan tidak ada pembelian dengan uang
- **Suasana.** Komentator berbahasa Indonesia, tayangan ulang gol, penonton yang bereaksi, dan musik menu orisinal

## Lapangan

| | Lapangan | Sifat bola |
|---|---|---|
| <img src="public/arena/utama.jpg" width="230" alt=""> | **Arena Utama**<br>Stadion tertutup | Laju dan pantulan normal |
| <img src="public/arena/pantai.jpg" width="230" alt=""> | **Pantai Senja**<br>Pasir di tepi laut | Pasir memperlambat bola, jadi andalkan operan pendek |
| <img src="public/arena/kota.jpg" width="230" alt=""> | **Atap Kota**<br>Puncak gedung, malam hari | Lantai keras, bola meluncur lebih jauh |
| <img src="public/arena/pabrik.jpg" width="230" alt=""> | **Pabrik Robot**<br>Di tengah jalur perakitan | Lantai baja, pantulannya paling kuat |
| <img src="public/arena/mars.jpg" width="230" alt=""> | **Koloni Mars**<br>Lapangan debu merah | Gravitasi rendah, bola melambung tinggi dan lama |

## Cara main

1. Buka [gamenya](https://robo-soccer-arena.web.app), lalu tekan tombol apa saja atau ketuk layar.
2. Pilih **Tanding** untuk melawan AI. Atur lapangan, mode, jumlah pemain, dan tingkat AI, lalu tekan **Kick-off**.
3. Untuk main dengan teman, pilih **Main bareng**, lalu **Buat ruang**. Kirim kode atau tautannya.
4. Cetak gol lebih banyak dari lawan dalam tiga menit. Saat main sendiri, kamu di Tim A yang putih dan oranye.

### Laptop

| Tombol | Aksi |
|---|---|
| `W` `A` `S` `D` | Bergerak |
| `Shift` | Sprint, memakai stamina |
| `Space` | Menendang, tahan untuk menambah tenaga |
| `E` | Mengoper |
| `F` | Tackle |
| `Q` | Ganti pemain |
| Mouse | Mengarahkan kamera. Klik arena untuk mengunci pointer |
| `T` `G` `B` | Emote, saat robot berhenti |
| `M` | Suara: Mati, Pelan, Penuh |
| `Esc` | Jeda |

Tambahan di mode senjata:

| Tombol | Aksi |
|---|---|
| Klik kiri | Menembak, atau menendang saat membawa bola |
| `R` atau klik kanan | Perisai, atau Tendangan Petir saat membawa bola |
| `C` | Dash |

### Ponsel

![Kontrol sentuh saat bertanding](docs/media/phone.webp)

Gerakkan robot dengan joystick di kiri dan pakai tombol aksi di kanan. Geser layar untuk mengarahkan kamera. Tombol wajah di atas membuka pilihan emote.

Game masuk ke layar penuh saat pertama diketuk. Safari di iPhone tidak menyediakannya, jadi pakai **Bagikan > Tambah ke Layar Utama**.

### Aturan mode senjata

- Satu senjata dipilih sebelum kick-off dan dibawa sepanjang laga.
- Pembawa bola tidak bisa menembak, jadi operan dan perlindungan dari rekan penting.
- Robot yang baterainya habis mati selama 3 detik, lalu menyala lagi dengan perisai singkat.
- Energi skill terisi seiring waktu, dan lebih cepat dari tembakan yang kena, operan, tackle, dan penyelamatan.

![Sepuluh senjata: senapan, shotgun, senapan runduk, senapan mesin, pelontar, kait magnet, dan senapan pulsa](docs/media/weapons.webp)

| Senjata | Jenis | Kelebihan |
|---|---|---|
| SR-47 | Senapan serbu | Seimbang di semua jarak |
| KR-16 | Karabin | Paling teliti di antara senjata otomatis |
| SM-9 | Pistol mitraliur | Sangat cepat di jarak dekat |
| SG-12 | Shotgun | Tujuh butir, paling kuat dari dekat |
| SN-50 | Senapan runduk | Satu peluru menguras hampir separuh baterai dan melepaskan bola |
| MG-60 | Senapan mesin | 40 peluru, tetapi isi ulangnya lama |
| GL-6 | Pelontar granat | Mementalkan lawan dan bola |
| RK-7 | Peluncur roket | Ledakan terbesar, satu roket setiap kali |
| KM-3 | Kait magnet | Menarik bola bebas atau lawan |
| PL-2 | Senapan pulsa | Ringan dan cepat diisi ulang |

Semua rancangannya orisinal. Senjata menguras baterai dan mendorong robot, tidak ada yang dihancurkan.

![Tampilan mata robot dengan KR-16 yang dicat](docs/media/first-person.webp)

| Skill | Energi | Efek |
|---|---|---|
| Dash | 30 | Melesat singkat |
| Perisai | 45 | Menahan tembakan, tackle, dan Tendangan Petir |
| Tendangan Petir | 65 | Bola menembus robot, kecuali yang berperisai |

## Koleksi

![Semua 14 skin robot, 10 bola, 13 motif senjata, dan 10 emote beserta kelangkaannya](docs/media/collection.webp)

Ada 47 barang: 14 skin robot, 10 bola, 13 motif senjata, dan 10 emote. Satu motif cocok untuk semua senjata. Empat di antaranya sudah kamu miliki sejak awal. Sisanya keluar dari peti, yang dibuka robot dengan menendang bola ke arahnya.

Laga yang selesai memberi 100 koin untuk menang, 60 untuk seri, dan 40 untuk kalah, ditambah 10 untuk tiap gol timmu, paling banyak lima gol. Satu peti seharga 100 koin.

| Kelangkaan | Peluang |
|---|---|
| Biasa | 55% |
| Langka | 30% |
| Epik | 12% |
| Legendaris | 3% |

Dalam sepuluh peti pasti ada satu barang Epik atau Legendaris. Barang kembar diganti koin. Koleksi tersimpan di browser, jadi menghapus data situs akan menghapusnya.

## Cara kerjanya

```mermaid
flowchart LR
  P["Keyboard, mouse, sentuhan"] --> S
  A["Robot AI"] --> S
  S["Simulasi laga<br/>aturan, senjata, fisika Rapier<br/>120 langkah per detik"] --> E["Kejadian<br/>gol, tackle, tembakan"]
  S --> V["Tampilan 3D<br/>Three.js dan React Three Fiber"]
  E --> F["Suara, komentator, efek"]
  S <-->|"WebRTC, atau Firebase sebagai cadangan"| G["Browser pemain lain"]
```

**Simulasi.** Pertandingan berjalan di [`src/match/simulation.js`](src/match/simulation.js) dengan 120 langkah fisika per detik, terpisah dari FPS. Pada 60 langkah, bola yang cepat bisa terjepit di pertemuan lantai dan dinding.

**AI.** Tiap robot menimbang pilihannya setiap 0,13 sampai 0,38 detik, tergantung tingkat kesulitan. Tembakan dinilai dari ruang yang ditinggalkan lawan, operan dari jalur yang bersih dan kemajuannya ke gawang. Kecepatan robot sama di semua tingkat. Yang berbeda hanya keputusan dan bidikannya. Kodenya di [`src/ai/`](src/ai).

**Main bareng.** Browser pembuat ruang menjalankan pertandingan untuk semua orang. Datanya dikirim langsung antar browser lewat WebRTC, 30 kali per detik. Jika jaringan tidak mengizinkan, datanya lewat Firebase, 10 kali per detik. Robotmu sendiri langsung bergerak di layarmu, lalu dikoreksi saat data dari host tiba. Kodenya di [`src/net/`](src/net).

**Performa.** Tribun, penonton, dan pemandangan digabung atau digambar sebagai instance, dan kualitas grafis menyesuaikan perangkat. Di laptop pengembangan (Quadro M1000M), laga dengan sepuluh skin berbeda berjalan 60 FPS di jendela 733 × 742.

Dibuat dengan React, Vite, Three.js, React Three Fiber, Drei, Rapier, dan Firebase, dalam JavaScript.

## Isi repo

```text
├── src/
│   ├── match/        aturan laga, simulasi, senjata, tayangan ulang, status game
│   ├── ai/           keputusan robot AI
│   ├── robot/        model robot, animasi, skin, emote, senjata
│   ├── ball/         bola, tendangan dan operan, skin bola
│   ├── stadium/      lapangan, gawang, tribun, penonton, lima tema
│   ├── scene/        kamera, cahaya, kualitas grafis otomatis
│   ├── vfx/          partikel, jejak bola, perisai, peluru, adegan peti
│   ├── input/        keyboard, mouse, dan sentuhan
│   ├── net/          ruang, WebRTC, jalur Firebase, sesi host dan tamu
│   ├── collection/   koin, peluang peti, barang tersimpan
│   ├── commentary/   kalimat komentar dan klip suara
│   ├── audio/        mesin suara, efek sintesis, pemutar musik
│   ├── ui/           menu, HUD, tombol sentuh
│   └── config/       semua angka pengaturan di satu tempat
├── public/           musik, efek suara, klip komentator, gambar, ikon
├── scripts/          pembuat suara komentator
├── docs/             rancangan, roadmap, daftar tugas, dan panduan
├── database.rules.json   aturan keamanan ruang online
└── firebase.json         pengaturan hosting
```

## Menjalankan sendiri

Siapkan Node.js 22.13 atau lebih baru, dan browser dengan WebGL 2.

```bash
git clone https://github.com/AkbarL090/robo-soccer-arena.git
cd robo-soccer-arena
npm install
npm run dev
```

Buka alamat yang muncul di terminal, biasanya `http://localhost:5173`. Tambahkan `?debug` untuk melihat collider dan FPS. Untuk mencoba di ponsel dengan Wi-Fi yang sama, jalankan `npm run dev -- --host`.

| Perintah | Fungsi |
|---|---|
| `npm run dev` | Server pengembangan |
| `npm run lint` | Memeriksa kode dengan ESLint |
| `npm run build` | Build produksi ke `dist/` |
| `npm run preview` | Mencoba hasil build |
| `npm run voice` | Membuat klip komentator, perlu API key sendiri, lihat [docs/SUARA_KOMENTATOR.md](docs/SUARA_KOMENTATOR.md) |

Untuk memakai proyek Firebase sendiri, ikuti [docs/ONLINE.md](docs/ONLINE.md). Kunci disimpan di `.env.local`, yang tidak ikut ke Git.

**FPS rendah?** Nyalakan akselerasi grafis di setelan browser, lalu buka ulang browsernya. Di laptop dengan dua GPU, atur browser ke Performa tinggi di setelan grafis Windows. Kamu juga bisa menurunkan **Grafis** di Pengaturan game.

## Status

Game sudah selesai dan bisa dimainkan. Main bareng sudah diuji dengan dua tab di satu laptop. Laga antar jaringan berbeda, iPhone, Safari, dan Firefox belum diuji. Yang belum dikerjakan ada di [docs/TASKS.md](docs/TASKS.md).

## Kredit

Dibuat oleh [AkbarL090](https://github.com/AkbarL090), dengan Claude sebagai asisten koding.

| Aset | Sumber |
|---|---|
| Robot, lapangan, skin, dan gambar | Dibuat untuk game ini |
| Musik menu | Disusun untuk game ini, dengan bank suara FluidR3 GM (MIT). Lihat [docs/MUSIK.md](docs/MUSIK.md) |
| Efek suara | Sintesis di browser dan [earshot](https://github.com/Leonxlnx/earshot) (MIT, bahan CC0) |
| Suara komentator | Dibuat dengan [ElevenLabs](https://elevenlabs.io) paket gratis, hanya untuk pemakaian nonkomersial |
| Font Saira Condensed | Omnibus-Type, SIL Open Font License 1.1 |

Kodenya boleh dibaca siapa saja. Belum ada lisensi open source, jadi mohon tanya dulu sebelum memakainya.
