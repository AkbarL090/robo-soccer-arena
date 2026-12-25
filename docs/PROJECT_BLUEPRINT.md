# Project Blueprint: ROBO SOCCER ARENA 3D

Dokumen ini menjelaskan apa yang dibangun. Urutan pengerjaannya ada di [DEVELOPMENT_ROADMAP.md](DEVELOPMENT_ROADMAP.md).

Yang sudah disepakati: nama, teknologi, platform laptop dan smartphone, visual stadion indoor semi-realistis, format 3 vs 3, warna utama kedua tim, adanya robot pemain dan robot AI, daftar fitur, daftar tombol, urutan milestone, komposisi 1 kiper dan 2 pemain lapangan, durasi 3 menit, hasil seri, dinding pembatas yang memantulkan bola, lapangan 30 × 20 m, dan tinggi robot sekitar 1,5 m.

Rincian lainnya adalah rancangan awal yang boleh diubah. Butir yang paling memengaruhi permainan diberi tanda **[Usulan]** dan perlu ditinjau pengguna.

## 1. Ringkasan

| Aspek | Keputusan |
|---|---|
| Genre | Sepak bola arcade dengan robot humanoid |
| Platform | Browser laptop dan smartphone |
| Format | 3 vs 3, satu pemain manusia dan robot AI |
| Visual | Semi-realistis, stadion indoor 3D |
| Teknologi | React, Vite, JavaScript, Three.js, R3F, Drei, Rapier |

**Di luar lingkup versi pertama [Usulan]:** akun pengguna, turnamen, dan aturan offside. Multiplayer, skin, dan gacha koin direncanakan di milestone 9 dan 10.

## 2. Alur permainan

1. Menu utama, pemain menekan Mulai.
2. Hitung mundur 3 detik, lalu kickoff.
3. Pertandingan berjalan dan timer menghitung mundur.
4. Saat gol, skor bertambah, ada jeda singkat, posisi di-reset, lalu kickoff untuk tim yang kebobolan.
5. Waktu habis, layar hasil muncul dengan pilihan main lagi atau kembali ke menu.

Fase pertandingan: `menu`, `countdown`, `playing`, `goal`, `paused`, `finished`.

## 3. Aturan pertandingan

| Aturan | Nilai |
|---|---|
| Jumlah robot | 3 per tim, 6 total |
| Robot pemain | 1 robot Tim A pada satu waktu |
| Robot AI | 2 robot Tim A lainnya dan 3 robot Tim B |
| Komposisi | 1 kiper dan 2 pemain lapangan per tim |
| Durasi | 3 menit, satu babak |
| Skor sama saat waktu habis | Seri |
| Bola keluar | Tidak ada, bola memantul pada dinding pembatas |
| Pelanggaran | Tidak ada, tackling gagal diberi jeda pemulihan **[Usulan]** |

**Gol sah** jika seluruh bola melewati garis gawang, di antara kedua tiang dan di bawah mistar. Satu kejadian hanya dihitung satu kali, dan gol bunuh diri dihitung untuk lawan.

**Pergantian pemain** berarti memindahkan kendali ke rekan satu tim, bukan substitusi dari bangku cadangan. Kendali berpindah ke rekan terdekat dengan bola, dan robot yang ditinggalkan langsung dikendalikan AI. Setelah passing, kendali otomatis pindah ke penerima.

**Bola macet** di sudut atau di antara robot selama 5 detik di-reset ke titik terdekat yang kosong **[Usulan]**.

## 4. Lapangan dan stadion

Sistem koordinat: 1 unit = 1 meter, Y ke atas, titik nol di tengah lapangan, panjang lapangan pada sumbu X.

| Elemen | Ukuran [Usulan] |
|---|---|
| Lapangan | 30 × 20 m (disetujui) |
| Gawang | Lebar 4 m, tinggi 2 m, kedalaman 1,2 m |
| Area kiper | 4 × 8 m |
| Radius lingkaran tengah | 3 m |
| Dinding pembatas terlihat | Tinggi 1 m |
| Pembatas tak terlihat | Sampai 8 m, supaya bola tidak keluar arena |

Isi stadion:

- Rumput sintetis dengan pola garis terang dan gelap serta marka putih
- Dua gawang dengan tiang dan jaring
- Tribun bertingkat di sekeliling lapangan, kursi memakai instancing
- Struktur atap, rangka lampu, dan lampu sorot
- Papan skor di dalam arena
- Papan iklan dengan grafis orisinal, tanpa merek nyata

Arah visual: arena olahraga berteknologi tinggi yang terlihat fungsional. Material memakai PBR dengan pantulan secukupnya. Pencahayaan putih dingin dari atas, dengan aksen warna tim di sisi masing-masing. Hindari neon berlebihan.

## 5. Robot

### Desain

- Humanoid orisinal, tinggi sekitar 1,5 m
- Bagian: kepala dengan visor, torso, pinggul, lengan atas dan bawah, tangan, paha, betis, dan telapak kaki
- Sendi terlihat mekanis: aktuator di bahu, siku, pinggul, lutut, dan pergelangan kaki
- Nomor punggung 1 sampai 3
- Dibangun dari geometri di dalam kode, tanpa file model eksternal **[Usulan]**

| Tim | Utama | Aksen | Sendi |
|---|---|---|---|
| Tim A | Putih `#F2F4F5` | Oranye `#F26A1B` | Hitam `#15171A` |
| Tim B | Navy `#14274E` | Silver `#B4BCC6` | Hitam `#15171A` |

Kode warna adalah **[Usulan]**. Robot yang dikendalikan pemain diberi penanda cincin di bawah kakinya.

### Gerakan

| Parameter | Nilai awal [Usulan] |
|---|---|
| Kecepatan jalan | 3,5 m/s |
| Kecepatan sprint | 5,5 m/s |
| Waktu mencapai kecepatan penuh | Sekitar 0,25 detik |
| Kecepatan putar | 540° per detik |
| Stamina sprint | 4 detik penuh, pulih dalam 6 detik |

- Arah gerak relatif terhadap kamera.
- Collider robot berupa kapsul dengan rotasi terkunci, sehingga robot tidak terguling oleh fisika. Efek jatuh dibuat lewat animasi.

### Animasi

Idle, jalan, lari, tendang, passing, tackling, terhuyung, dan selebrasi. Animasi dibuat secara prosedural dari sudut sendi **[Usulan]**. Laju langkah mengikuti kecepatan sebenarnya supaya kaki tidak terlihat meluncur.

## 6. Bola dan aksi

| Parameter | Nilai awal [Usulan] |
|---|---|
| Radius | 0,15 m |
| Massa | 0,43 kg |
| Restitusi | 0,6 |
| Kecepatan maksimum | 22 m/s |

CCD diaktifkan pada bola supaya tidak menembus dinding atau tiang saat bergerak cepat.

| Aksi | Perilaku [Usulan] |
|---|---|
| Dribble | Otomatis saat robot dekat bola. Bola didorong pelan ke depan kaki, tidak ditempelkan, sehingga tetap bisa direbut |
| Tendang | Tahan untuk menambah tenaga, maksimum 0,8 detik. Kecepatan bola 10 sampai 20 m/s, dengan sedikit bantuan arah ke gawang |
| Passing | Menuju rekan yang paling sesuai dengan arah hadap. Tenaga menyesuaikan jarak |
| Tackling | Terjangan pendek ke depan dengan jangkauan 1,2 m. Berhasil jika mengenai bola, jeda ulang 1,5 detik |

Aksi tendang, passing, dan tackling hanya memengaruhi bola jika bola berada dalam jangkauan.

## 7. AI

Setiap robot AI memakai mesin keadaan sederhana. Keputusan diperbarui sekitar 5 kali per detik dengan waktu yang disebar antar robot, sedangkan gerakan tetap diperbarui setiap langkah fisika **[Usulan]**.

| Peran | Perilaku |
|---|---|
| Kiper | Menjaga posisi antara bola dan gawang, maju saat bola dekat, membuang bola |
| Penyerang | Mengejar bola, menggiring, menendang saat ada peluang |
| Pendukung | Membuka ruang untuk passing, menutup jalur lawan |

- Hanya satu pemain lapangan per tim yang mengejar bola. Peran penyerang dan pendukung ditukar sesuai situasi, dengan jeda supaya tidak berganti terus-menerus.
- Jika pemain mengendalikan kiper, rekan AI tidak mengambil alih posisi gawang secara otomatis pada versi pertama **[Usulan]**.
- Tingkat kesulitan: mudah, normal, sulit. Pembedanya adalah waktu reaksi, akurasi, dan agresivitas. Kecepatan robot tetap sama **[Usulan]**.

AI dan pemain memakai antarmuka perintah yang sama: `{ move, sprint, kick, pass, tackle }`. Dengan begitu aturan fisiknya sama untuk semua robot.

## 8. Kamera, kontrol, dan UI

### Kamera

Mode Ikuti robot adalah kamera orang ketiga. Setelah pemain berhenti memutarnya, kamera perlahan kembali mengarah ke permainan. Mode Siaran melihat dari samping lapangan dan mengikuti bola. Kamera tidak menembus dinding stadion.

### Laptop

| Input | Aksi |
|---|---|
| W A S D | Bergerak |
| Shift | Sprint |
| Space | Menendang |
| E | Passing |
| Q | Ganti pemain |
| F | Tackling |
| Mouse | Kamera |
| Esc | Jeda **[Usulan]** |

Mouse memakai pointer lock setelah pemain mengeklik arena **[Usulan]**.

### Smartphone

- Joystick virtual di kiri bawah
- Tombol tendang, passing, tackling, sprint, dan ganti pemain di kanan bawah
- Geser area layar yang kosong untuk kamera
- Mendukung multi-touch: bergerak, mengarahkan kamera, dan menekan aksi secara bersamaan
- Orientasi landscape, dengan pesan untuk memutar ponsel saat portrait **[Usulan]**
- Target sentuh minimal 48 px dan memperhatikan safe area
- Halaman tidak ikut tergulir atau ter-zoom saat bermain

### UI

Menu utama, HUD (skor, timer, stamina, tenaga tendangan, radar), hitung mundur, notifikasi gol, menu jeda, dan layar hasil. UI dibuat dengan HTML dan CSS di atas canvas supaya teks tetap tajam. Teks antarmuka berbahasa Indonesia **[Usulan]**.

## 9. Arsitektur

Struktur yang dituju. Folder dibuat bertahap sesuai milestone.

```text
src/
├── main.jsx
├── App.jsx                 # Canvas dan lapisan UI
├── config/                 # Angka desain: lapangan, robot, bola, tim, kualitas
├── scene/                  # Scene utama, pencahayaan, kamera
├── stadium/                # Lapangan, marka, gawang, tribun, atap, pembatas
├── robot/                  # Model, controller, animasi
├── ball/                   # Bola dan aksi terhadap bola
├── ai/                     # Peran, keputusan, posisi
├── match/                  # Fase, skor, timer, deteksi gol, reset
├── input/                  # Keyboard, mouse, sentuh
├── audio/                  # Sintesis dan pemutaran suara
├── vfx/                    # Partikel, jejak bola, sorot lampu
└── ui/                     # Menu, HUD, kontrol mobile
```

Alur data:

```text
Keyboard / mouse ─┐
Kontrol sentuh ───┼─> perintah robot ─> controller ─> Rapier ─> tampilan 3D
AI ───────────────┘                                    │
                                                       └─> deteksi gol ─> match ─> UI
```

| Jenis data | Tempat |
|---|---|
| Posisi dan kecepatan | Rapier, dibaca lewat `ref` |
| Input | Objek mutable di luar state React |
| Skor, fase, waktu tersisa per detik | Store kecil dengan `useSyncExternalStore`, tanpa dependency tambahan **[Usulan]** |

Fisika memakai langkah tetap 1/120 detik supaya hasilnya konsisten di perangkat dengan FPS berbeda. Pada simulasi 10.800 tembakan 22 m/s, langkah 1/60 membuat bola tersangkut di dinding 46 kali, sedangkan 1/120 tidak pernah.

## 10. Target performa

| Metrik | Laptop | Smartphone |
|---|---|---|
| Frame rate | 60 FPS | Minimal 30 FPS |
| Draw call | Maksimum 200 | Maksimum 120 |
| Device pixel ratio | Maksimum 2 | Maksimum 1,5 |
| Bayangan | Shadow map 2048 | 1024 atau bayangan sederhana |

Semua angka di atas adalah **[Usulan]**. Ukuran JavaScript ditargetkan maksimum 1,5 MB gzip. Sebagai acuan, scene uji kecil dengan Three.js, R3F, Drei, dan Rapier sudah berukuran sekitar 1,17 MB gzip.

Browser sasaran: versi terbaru Chrome, Edge, Firefox, dan Safari, termasuk Chrome Android dan Safari iOS.

Cara mencapainya: cahaya stadion dihitung sekali saat memuat, setiap robot adalah satu SkinnedMesh, dan kualitas Otomatis menurunkan resolusi jika FPS di bawah 52.

## 11. Suara, efek, dan tayangan ulang

- Simulasi hanya mengirim kejadian (`strike`, `bounce`, `tackle`, `save`, `goal`, `phase`). `AudioEngine` dan `EffectsDirector` menerjemahkannya menjadi suara dan efek.
- Suara dibuat dari osilator dan derau lewat Web Audio. Volume dan arah mengikuti posisi kamera.
- Gerak partikel dihitung GPU. CPU hanya menulis data saat partikel lahir.
- Jumlah penonton dan partikel mengikuti kualitas grafis. Penonton tidak ditampilkan jika browser menggambar dengan CPU.
- Setelah gol ada gerak lambat 0,7 detik, selebrasi, lalu tayangan ulang sekitar 5 detik yang bisa dilewati.
- Getaran dan pelebaran lensa kamera dimatikan jika sistem pengguna meminta gerakan minimal.

## 12. Senjata, skill, dan komentator

- Aturan tempur ada di `src/match/combat.js`, angka keseimbangan di `src/config/weapons.js`, dan keputusan AI di `src/ai/combatBrain.js`.
- Senjata hanya menguras baterai dan mendorong. Tidak ada kekerasan terhadap manusia, dan robot selalu menyala lagi.
- Ada sepuluh senjata. Pemain memilih satu sebelum laga, dan senjata itu ikut berpindah saat pemain berganti robot. Robot AI membawa senjata tetap dari `HOME_WEAPONS`.
- Magazen terisi sendiri jika tidak menembak 2,5 detik.
- Motif senjata ada di `src/robot/finishes.js` dan hanya mengubah tampilan.
- Target keseimbangan di tingkat Normal: robot mati di bawah 10% waktu, dan gol per laga setara mode Klasik.
- Komentator memilih kalimat berdasarkan prioritas. Gol selalu memotong kalimat lain. Suaranya berupa klip AI di `public/voice/`, dibuat dengan `npm run voice`.

### Pilihan lapangan

Tema ada di `src/config/arenas.js`. Ukuran lapangan sama, sedangkan gravitasi, hambatan, dan pantulan bola berbeda.

| Lapangan | Sifat bola |
|---|---|
| Arena Utama | Normal |
| Pantai Senja | Cepat berhenti, pantulan rendah |
| Atap Kota | Meluncur lebih jauh |
| Pabrik Robot | Pantulan paling kuat |
| Koloni Mars | Gravitasi rendah, melambung tinggi |

### Main bareng

Kode ada di `src/net/`. Host menjalankan `MatchSimulation`, tamu hanya menampilkannya. Robot sendiri diperkirakan langsung di perangkat tamu, lalu dikoreksi dengan posisi dari host. Robot lain ditampilkan sekitar 0,1 detik tertinggal supaya mulus.

## 13. Risiko

| Risiko | Penanganan |
|---|---|
| Performa ponsel rendah | Tingkat kualitas otomatis, instancing, pembatasan DPR |
| Bola menembus objek | CCD, dinding tebal, pembatasan kecepatan |
| Bola macet | Deteksi dan reset otomatis |
| Semua AI mengerumuni bola | Pembagian peran, satu pengejar per tim |
| Kontrol sentuh saling mengganggu | Pelacakan `pointerId` per kontrol |
| Unduhan awal besar | Layar pemuatan dan pemisahan bundle |
