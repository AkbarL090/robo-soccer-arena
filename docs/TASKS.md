# Tasks: ROBO SOCCER ARENA 3D

**Milestone aktif:** Milestone 9, tersisa penyiapan Firebase oleh pengguna dan uji dengan orang sungguhan
**Status:** game bisa dimainkan penuh, sendiri maupun bareng, di lima lapangan
**Terakhir diperbarui:** 25 Desember 2026

Keterangan: `[ ]` belum selesai, `[x]` selesai dan sudah diperiksa. Setiap milestone hanya boleh dimulai setelah disetujui pengguna.

## Persiapan

- [x] P-01 Buat proyek React + Vite
- [x] P-02 Pasang Three.js, React Three Fiber, Drei, dan Rapier
- [x] P-03 Buat dokumen proyek
- [ ] P-04 Jalankan `npm run lint` dan `npm run build` di laptop pengguna
- [x] P-05 Pengguna meninjau butir **[Usulan]** di blueprint
- [x] P-06 Pengguna menyetujui dimulainya Milestone 1

## Milestone 1: Fondasi lingkungan 3D dan stadion

- [x] M1-01 Buat `src/config/` untuk ukuran lapangan, gawang, dan warna tim
- [x] M1-02 Ganti tampilan template di `App.jsx` dengan canvas layar penuh, tanpa menghapus aset lama
- [x] M1-03 Sesuaikan CSS global serta judul dan bahasa di `index.html`
- [x] M1-04 Buat scene utama, provider fisika, dan kamera orbit sementara
- [x] M1-05 Buat rumput dan marka lapangan
- [x] M1-06 Buat dua gawang dengan tiang dan jaring
- [x] M1-07 Buat dinding pembatas
- [x] M1-08 Buat tribun dengan kursi instancing
- [x] M1-09 Buat atap, rangka lampu, papan skor statis, dan papan iklan orisinal
- [x] M1-10 Atur pencahayaan, bayangan, dan material
- [x] M1-11 Pasang collider statis dan periksa dengan mode debug
- [x] M1-12 Uji lint, build, resize, FPS laptop, dan pembukaan di smartphone
  - [x] Lint, build, resize, dan simulasi layar smartphone di Chromium
  - [x] Waktu GPU per frame di laptop pengguna
  - [x] FPS menurut pengguna: Chrome 3 FPS, Edge 25 sampai 30 FPS. Ditindaklanjuti dengan optimasi di bawah.
- [x] M1-13 Laporkan hasil dan tunggu persetujuan

## Milestone 2: Robot dan sistem pergerakan

- [x] M2-01 Tambahkan konfigurasi robot
- [x] M2-02 Buat model robot dengan hierarki sendi
- [x] M2-03 Terapkan warna Tim A dan Tim B serta nomor punggung
- [x] M2-04 Buat rigid body dan collider kapsul
- [x] M2-05 Buat input keyboard dan antarmuka perintah robot
- [x] M2-06 Buat gerakan relatif kamera dengan akselerasi dan rotasi
- [x] M2-07 Tambahkan sprint dan stamina
- [x] M2-08 Buat kamera orang ketiga dengan kontrol mouse
- [x] M2-09 Tambahkan penanda robot aktif
- [x] M2-10 Uji kriteria selesai, laporkan, dan tunggu persetujuan

## Milestone 3: Fisika bola

- [x] M3-01 Buat bola dengan collider, material fisika, dan CCD
- [x] M3-02 Batasi kecepatan bola dan atur hambatan
- [x] M3-03 Buat deteksi jangkauan dan dribble
- [x] M3-04 Buat tendangan bertenaga dengan Space
- [x] M3-05 Buat passing dengan E
- [x] M3-06 Buat tackling dengan F dan jeda ulangnya
- [x] M3-07 Buat sensor gol
- [x] M3-08 Buat reset bola dan deteksi bola macet
- [x] M3-09 Uji kriteria selesai, laporkan, dan tunggu persetujuan

## Milestone 4: Animasi robot

- [x] M4-01 Buat sistem pose sendi dan transisi
- [x] M4-02 Buat animasi idle, jalan, dan lari
- [x] M4-03 Buat animasi tendang dan passing dengan waktu kontak yang selaras
- [x] M4-04 Buat animasi tackling dan terhuyung
- [x] M4-05 Buat animasi selebrasi
- [x] M4-06 Uji kriteria selesai, laporkan, dan tunggu persetujuan

## Milestone 5: AI pemain

- [x] M5-01 Hubungkan AI ke antarmuka perintah robot
- [x] M5-02 Buat pembacaan situasi pertandingan
- [x] M5-03 Buat pembagian peran dan pengejar bola
- [x] M5-04 Buat perilaku kiper
- [x] M5-05 Buat perilaku penyerang
- [x] M5-06 Buat perilaku pendukung
- [x] M5-07 Tambahkan penghindaran antar robot
- [x] M5-08 Tambahkan tiga tingkat kesulitan
- [x] M5-09 Uji enam robot AI selama 5 menit
- [x] M5-10 Uji kriteria selesai, laporkan, dan tunggu persetujuan

## Milestone 6: Sistem pertandingan 3 vs 3

- [x] M6-01 Buat store pertandingan dan fase permainan
- [x] M6-02 Atur formasi dan kickoff
- [x] M6-03 Hubungkan sensor gol dengan skor dan reset
- [x] M6-04 Buat timer, jeda, dan akhir pertandingan
- [x] M6-05 Buat pergantian pemain dengan Q
- [x] M6-06 Buat HUD sederhana dan papan skor arena yang aktif
- [x] M6-07 Buat fungsi main lagi
- [x] M6-08 Uji kriteria selesai, laporkan, dan tunggu persetujuan

## Milestone 7: UI dan kontrol mobile

- [x] M7-01 Buat menu utama dan pilihan kesulitan
- [x] M7-02 Buat HUD final
- [x] M7-03 Buat menu jeda, layar hasil, dan panduan kontrol
- [x] M7-04 Buat joystick virtual
- [x] M7-05 Buat tombol aksi
- [x] M7-06 Buat geser layar untuk kamera dengan dukungan multi-touch
- [x] M7-07 Tangani orientasi, safe area, gulir, dan zoom halaman
- [ ] M7-08 Uji di smartphone nyata (simulasi sentuh dan multi-touch di Chromium sudah lolos)
- [ ] M7-09 Uji kriteria selesai, laporkan, dan tunggu persetujuan

## Milestone 8: Optimasi dan pengujian

- [x] M8-01 Ukur performa awal di laptop dan smartphone
- [x] M8-02 Buat tingkat kualitas grafis
- [x] M8-03 Kurangi draw call dan alokasi per frame
- [x] M8-04 Pisahkan bundle dan buat layar pemuatan
- [x] M8-05 Buat pesan untuk perangkat tanpa WebGL 2
- [ ] M8-06 Uji lintas browser dan perangkat (Chromium lolos, Edge dan Chrome versi baru perlu dicoba pengguna, Firefox dan Safari belum)
- [x] M8-07 Uji lima pertandingan berturut-turut
- [x] M8-08 Perbaiki bug dan perbarui README
- [ ] M8-09 Uji kriteria selesai dan laporkan hasil akhir

## Pengembangan lanjutan

- [x] L-01 Suara: tendangan, pantulan, tiang, jaring, tackle, langkah, peluit, klakson, dan penonton
- [x] L-02 Efek: percikan, rumput, debu, jejak bola, gelombang kejut, konfeti, kilat kamera, sorot lampu, papan GOL
- [x] L-03 Jaring gawang yang melendut dan menahan bola
- [x] L-04 Penonton yang bereaksi per tim
- [x] L-05 Gerak lambat, getaran kamera, dan pelebaran lensa saat sprint
- [x] L-06 Tayangan ulang gol yang bisa dilewati
- [x] L-07 Penanda penerima operan, cincin tenaga, panah bola, dan ganti pemain otomatis (opsional)
- [ ] L-08 Pengguna menilai keseimbangan suara dengan telinga
- [ ] L-09 Uji suara dan FPS di smartphone nyata

## Mode senjata, skill, dan komentator

- [x] S-01 Tiga senjata, baterai robot, mati daya, dan menyala lagi
- [x] S-02 Skill Dash, Perisai, dan Tendangan Petir
- [x] S-03 AI yang memakai senjata dan skill sesuai tingkat kesulitan
- [x] S-04 Format 5 vs 5 dengan pembagian posisi AI
- [x] S-05 Kamera Mata robot dan bidikan dengan crosshair
- [x] S-06 HUD tempur, daftar robot yang mati daya, dan tombol sentuh
- [x] S-07 Komentator bahasa Indonesia, suara dan teks
- [ ] S-08 Pengguna menilai rasa senjata, kekuatan lawan, dan suara komentator

## Milestone 9: Multiplayer online

- [x] M9-01 Pengguna memilih Firebase untuk ruang dan hosting
- [x] M9-02 Simulasi menerima perintah dari banyak pemain
- [x] M9-03 Ruang dengan kode dan tautan undangan
- [x] M9-04 Pengiriman keadaan pertandingan dan penghalusan gerak
- [x] M9-05 Pemain yang terputus digantikan AI dan bisa masuk lagi
- [x] M9-06 Proyek Firebase `robo-soccer-arena`: login anonim, database Singapore, aturan, dan aplikasi web
- [x] M9-08 Game terpasang di `https://robo-soccer-arena.web.app` oleh pengguna
- [ ] M9-07 Uji dengan minimal empat orang di jaringan berbeda

## Tampilan dan suara baru

- [x] V-01 Menu bergaya game bola dengan barisan robot 3D
- [x] V-02 Lima pilihan lapangan dengan sifat bola berbeda
- [x] V-03 Skrip pembuat klip suara komentator dan pemutarannya
- [x] V-04 Pengguna mencoba klip pertama. Hasilnya kaku dan berlogat asing
- [x] V-05 Naskah komentator baru dengan arahan gaya, model v4, dan efek siaran TV
- [x] V-06 Contoh suara baru disetujui pengguna, 188 klip sudah dibuat
- [x] V-07 Musik koplo dan rock buatan sendiri, serta pilihan Laguku
- [x] V-08 Layar judul, bunyi menu, peluit, dan sorakan baru
- [x] V-10 Komentator menyebut nama pemain saat main bareng
- [ ] V-09 Pengguna menilai musik dan efek suara dengan telinga

## Milestone 10: Skin dan gacha koin

- [x] M10-01 Koin dari pertandingan dan penyimpanan di browser
- [x] M10-02 14 skin robot dan 10 bola, tiga di antaranya membawa warna jejak sendiri
- [x] M10-03 Gacha dengan peluang yang ditampilkan dan jaminan 10 tarikan
- [x] M10-04 Layar Koleksi, barang bisa dicoba langsung di robot
- [x] M10-05 10 emote di tombol T, G, B dan tombol sentuh
- [x] M10-06 Skin, bola, dan emote terlihat oleh pemain lain saat main bareng
- [ ] M10-07 Efek gol khusus
- [ ] M10-08 Pengguna menilai tampilan barang dan laju dapat koin

## Gudang senjata

- [x] G-01 Sepuluh senjata bergaya militer dengan sifat, suara, dan bentuk sendiri
- [x] G-02 Satu senjata per laga, dipilih di layar Pilih senjata. Tombol 1, 2, 3 dan scroll tidak dipakai lagi
- [x] G-03 12 motif senjata di gacha, terlihat oleh pemain lain saat main bareng
- [x] G-04 Robot memegang senjata dengan dua tangan
- [ ] G-05 Pengguna menilai kekuatan, suara, dan tampilan senjata di laptop dan ponsel

## Tampilan kedua dan persiapan portofolio

- [x] P-01 Kartu Main bareng, Koleksi, dan Pengaturan bergambar dan bergerak
- [x] P-02 Adegan gacha: robot menendang bola ke peti, lalu hadiahnya keluar
- [x] P-03 Kontrol sentuh baru dengan ikon, cincin energi dan peluru, dan ukuran yang mengikuti tinggi layar
- [x] P-04 Layar penuh otomatis di ponsel, ikon aplikasi, dan manifest untuk layar utama
- [x] P-05 Tanda "made by AkbarL090" di menu, layar judul, layar jeda, dan papan belakang gawang
- [x] P-06 Judul, deskripsi, dan gambar pratinjau saat tautan dibagikan
- [ ] P-07 Uji layar penuh dan kontrol baru di ponsel nyata
- [x] P-08 README Inggris dan Indonesia dengan animasi laga, tangkapan layar, cara main, isi folder, dan penjelasan teknis
- [ ] P-09 Uji otomatis di dalam repo, dijalankan GitHub Actions
- [ ] P-10 Memilih lisensi kode. Klip suara ikut diunggah, hanya untuk pemakaian nonkomersial
- [x] P-11 Diunggah ke github.com/AkbarL090/robo-soccer-arena

## Catatan keputusan

| Tanggal | Keputusan |
|---|---|
| 25 Des 2026 | Proyek memakai JavaScript dan dikerjakan dalam delapan milestone |
| 25 Des 2026 | Setiap milestone memerlukan persetujuan pengguna sebelum dimulai |
| 25 Des 2026 | Tombol: Q untuk ganti pemain, F untuk tackling |
| 25 Des 2026 | Enam usulan desain awal disetujui, Milestone 1 dimulai |
| 25 Des 2026 | Langkah fisika 1/120 detik, supaya bola cepat tidak tersangkut di dinding |
| 25 Des 2026 | Pengguna menyetujui pengerjaan dilanjutkan sampai game selesai |
| 25 Des 2026 | Cahaya stadion dipanggang ke warna vertex, hanya satu lampu yang dihitung setiap frame |
| 25 Des 2026 | Inti permainan dipisah dari React di `src/match/simulation.js`, sehingga bisa diuji tanpa tampilan |
| 25 Des 2026 | Setelah passing, kendali otomatis pindah ke penerima |
| 25 Des 2026 | Dua mode kamera: Ikuti robot dan Siaran |
| 25 Des 2026 | Mode senjata menjadi mode utama, mode Klasik tetap ada |
| 25 Des 2026 | Pembawa bola tidak bisa menembak, supaya kerja sama tetap penting |
| 25 Des 2026 | Urutan berikutnya: multiplayer, lalu skin dan gacha koin |
| 25 Des 2026 | Suara browser dihapus. Komentator memakai klip AI yang dibuat di laptop pengguna |
| 25 Des 2026 | Main bareng: host menjalankan simulasi, WebRTC langsung, Firebase sebagai penghubung dan jalur cadangan |
| 25 Des 2026 | Lagu artis tidak dimasukkan ke game karena hak cipta. Pemain bisa memakai berkasnya sendiri, hanya di browsernya |
| 25 Des 2026 | Dependency `firebase` ditambahkan atas permintaan pengguna |
| 25 Des 2026 | Konfigurasi web Firebase disimpan di `src/config/firebaseProject.js`, karena nilainya publik. `.env.local` tetap bisa menggantinya |
| 25 Des 2026 | Gacha hanya memakai koin dari bermain. Barang yang belum dimiliki didahulukan |
| 25 Des 2026 | Tiap lapangan mengubah tampilan dan sifat bola, ukurannya tetap 30 x 20 m |

## Hasil pengujian

| Uji | Hasil |
|---|---|
| Aturan dan kontrol (21 uji otomatis pada simulasi) | Lolos semua |
| 18 laga AI lawan AI, 3 menit | Rata-rata 5,6 gol per laga, bola tidak pernah keluar arena |
| Aturan tempur (16 uji otomatis) | Lolos semua |
| 48 laga AI dengan senjata, 3 vs 3 dan 5 vs 5 | 3,4 sampai 6,9 gol per laga, robot mati 2 sampai 11% waktu |
| Tingkat kesulitan melawan pemain skrip sederhana, 6 laga | Mudah 6 menang. Normal 2 menang, 2 seri, 2 kalah. Sulit 1 seri, 5 kalah |
| 60 laga AI di lima lapangan | 3,5 sampai 7,5 gol per laga, bola tidak pernah keluar arena |
| Main bareng, 2 dan 4 pemain di browser terpisah | Lolos, dengan Firebase tiruan di komputer uji yang memakai `database.rules.json` asli |
| Main bareng di Firebase sungguhan, 2 tab di satu laptop | Lolos: buat ruang, gabung, nama pemain, sambungan langsung, jalur lewat server, dan data ruang terhapus setelah selesai |
| Gacha, 200.000 tarikan | Peluang sesuai layar, selisih di bawah 0,5 poin. Jaminan 10 tarikan tidak pernah terlewat |
| Tampilan ponsel di 5 ukuran, 667 x 375 sampai 915 x 412, termasuk tinggi 260 | Tidak ada tombol atau panel yang bertumpuk. Diuji dengan emulasi sentuh, belum di ponsel nyata |
| Lama melengkapi koleksi (simulasi) | Rata-rata 8.400 koin, kira-kira 90 laga |
| Skin, bola, dan emote untuk 3 pemain online | Sama di semua layar, termasuk pemain yang menyusul dan yang lewat server |
| Perkiraan gerak robot sendiri | Selisih tengah 3 cm lewat sambungan langsung, 10 cm lewat server, pada jaringan lokal |
| Skrip suara | Lolos dengan layanan tiruan. Belum diuji dengan kunci sungguhan |
| 6 laga berturut-turut di browser | Memori stabil, sekitar 57 sampai 58 MB |
| Waktu GPU di Quadro M1000M, 1920 x 1080 | 4,7 ms saat bermain, 4,8 ms saat gol dengan semua efek |
| Waktu GPU lima lapangan, 5 vs 5 dengan senjata, 2400 x 1350 piksel | 8,2 sampai 8,9 ms, batas untuk 60 FPS adalah 16,7 ms |
| Sepuluh skin berbeda dan bola Supernova sekaligus, 5 vs 5, di laptop pengguna | Tetap 60 FPS pada jendela 733 x 742. Ganti skin sekali klik 0,09 detik |
| FPS menurut pengguna | Edge dengan GPU NVIDIA: 60 FPS |
| Draw call | 41 sampai 46, target maksimum 120 |
| Ukuran JavaScript | Sekitar 1,24 MB gzip, target maksimum 1,5 MB |

## Masalah yang diketahui

- Chrome di laptop pengguna memakai Microsoft Basic Render Driver, jadi game digambar dengan CPU. Menu menampilkan petunjuk untuk menyalakannya dan resolusi diturunkan otomatis.
- Console menampilkan peringatan `THREE.Clock` dan parameter inisialisasi Rapier. Keduanya berasal dari library dan tidak mengganggu.
- Mengganti tingkat Grafis memuat ulang arena, jadi pilihannya hanya ada di menu utama.
- Aset bawaan template di `src/assets/` dan `public/icons.svg` tidak dipakai dan boleh dihapus.
