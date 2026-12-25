# Development Roadmap: ROBO SOCCER ARENA 3D

Proyek dikerjakan dalam delapan milestone berurutan. Rincian desain ada di [PROJECT_BLUEPRINT.md](PROJECT_BLUEPRINT.md), dan checklist ada di [TASKS.md](TASKS.md).

## Aturan perpindahan milestone

Milestone berikutnya dimulai hanya jika:

1. Semua kriteria selesai terpenuhi.
2. `npm run lint` dan `npm run build` lolos.
3. Game sudah dicoba di browser tanpa error di console.
4. `docs/TASKS.md` sudah diperbarui.
5. Pengguna sudah mencoba hasilnya dan memberi persetujuan.

## Ringkasan

| No | Milestone | Hasil yang bisa dicoba |
|---|---|---|
| 1 | Fondasi lingkungan 3D dan stadion | Melihat stadion dari berbagai sudut |
| 2 | Robot dan sistem pergerakan | Mengendalikan satu robot di lapangan |
| 3 | Fisika bola | Menggiring, menendang, dan mencetak bola ke gawang |
| 4 | Animasi robot | Robot bergerak dan menendang secara meyakinkan |
| 5 | AI pemain | Bermain melawan dan bersama robot AI |
| 6 | Sistem pertandingan 3 vs 3 | Pertandingan lengkap dari kickoff sampai hasil |
| 7 | UI dan kontrol mobile | Bermain penuh di smartphone |
| 8 | Optimasi dan pengujian | Versi siap rilis |

## Milestone 1: Fondasi lingkungan 3D dan stadion

**Tujuan:** scene 3D yang stabil dengan stadion indoor lengkap.

**Lingkup:** canvas layar penuh, konfigurasi lapangan, rumput dan marka, dua gawang, dinding pembatas, tribun, atap, pencahayaan, serta kamera orbit sementara. Collider statis untuk lantai, dinding, dan gawang disiapkan di sini.

**Tidak termasuk:** robot, bola, input permainan, dan HUD.

**Kriteria selesai:**
- Stadion tampil penuh dan mengikuti ukuran jendela.
- Ukuran lapangan dan gawang sesuai blueprint dan berasal dari `src/config/`.
- Kamera bisa diputar dan di-zoom tanpa masuk ke bawah lapangan.
- Collider statis terlihat benar dalam mode debug Rapier.
- Sekitar 60 FPS di laptop pengguna, dan scene bisa dibuka di smartphone.

## Milestone 2: Robot dan sistem pergerakan

**Tujuan:** satu robot yang nyaman dikendalikan.

**Lingkup:** model robot dengan hierarki sendi, dua skema warna tim, controller fisika, WASD, Shift untuk sprint, stamina, dan kamera orang ketiga dengan mouse.

**Tidak termasuk:** bola, AI, dan animasi lengkap. Robot boleh terlihat kaku.

**Kriteria selesai:**
- Robot bergerak ke delapan arah relatif terhadap kamera, dengan kecepatan diagonal yang sama.
- Sprint dan stamina berfungsi.
- Robot tidak menembus dinding, tidak terguling, dan berhenti saat jendela kehilangan fokus.
- Kedua skema warna tim bisa ditampilkan.
- Kamera mengikuti robot tanpa bergetar.

## Milestone 3: Fisika bola

**Tujuan:** interaksi bola yang terasa alami dan bisa diprediksi.

**Lingkup:** bola dengan CCD, pantulan, dribble, tendangan dengan Space, passing dengan E, tackling dengan F, sensor gawang, dan reset bola. Passing dan tackling diuji terhadap robot diam.

**Tidak termasuk:** skor resmi, timer, dan keputusan AI.

**Kriteria selesai:**
- Bola tidak menembus dinding, tiang, atau lantai pada kecepatan maksimum.
- Tenaga tendangan mengikuti lama tombol ditahan.
- Passing sampai ke robot rekan yang dituju.
- Tackling bisa merebut bola dari robot diam.
- Sensor gawang mencatat tepat satu kejadian per gol, dan tidak aktif saat bola hanya mengenai tiang.

## Milestone 4: Animasi robot

**Tujuan:** gerakan robot yang terbaca dan selaras dengan aksinya.

**Lingkup:** idle, jalan, lari, tendang, passing, tackling, terhuyung, dan selebrasi, beserta transisinya.

**Kriteria selesai:**
- Langkah kaki selaras dengan kecepatan robot.
- Bola bergerak saat kaki menyentuhnya dalam animasi tendang dan passing.
- Transisi antar animasi tidak melompat.
- Input tetap responsif, animasi tidak menunda gerakan.

## Milestone 5: AI pemain

**Tujuan:** robot AI yang memahami perannya.

**Lingkup:** antarmuka perintah bersama, peran kiper, penyerang, dan pendukung, pembagian pengejar bola, penghindaran rekan, serta tiga tingkat kesulitan.

**Kriteria selesai:**
- AI bisa menggiring, melakukan passing, menendang ke arah gawang yang benar, dan melakukan tackling.
- Kiper menjaga gawang dan membuang bola.
- Robot satu tim tidak mengerumuni bola.
- Enam robot AI bisa bermain sendiri selama 5 menit tanpa macet permanen.
- Perbedaan tingkat kesulitan terasa.

## Milestone 6: Sistem pertandingan 3 vs 3

**Tujuan:** pertandingan lengkap dengan aturan.

**Lingkup:** formasi, fase pertandingan, kickoff, gol, skor, timer, pergantian pemain dengan Q, jeda, dan hasil akhir. HUD masih sederhana.

**Kriteria selesai:**
- Pertandingan berjalan dari hitung mundur sampai hasil tanpa memuat ulang halaman.
- Skor benar, termasuk untuk gol bunuh diri.
- Timer berhenti saat jeda dan selebrasi gol.
- Pergantian pemain memindahkan kendali, kamera, dan penanda dengan benar.
- Main lagi mengembalikan semua keadaan ke awal.

## Milestone 7: UI dan kontrol mobile

**Tujuan:** antarmuka final dan pengalaman bermain penuh di smartphone.

**Lingkup:** menu utama, HUD final, menu jeda, layar hasil, panduan kontrol, joystick virtual, tombol aksi, geser kamera, orientasi, dan safe area.

**Kriteria selesai:**
- Semua aksi laptop tersedia di smartphone.
- Bergerak, mengarahkan kamera, dan menekan aksi bisa dilakukan bersamaan.
- Halaman tidak tergulir atau ter-zoom saat bermain.
- HUD terbaca di layar kecil dan tidak menutupi area penting.
- Diuji di smartphone nyata, bukan hanya emulator.

## Milestone 8: Optimasi dan pengujian

**Tujuan:** performa sesuai target dan versi yang siap rilis.

**Lingkup:** profiling, tingkat kualitas grafis, pengurangan draw call, pemisahan bundle, layar pemuatan, pesan untuk perangkat tanpa WebGL 2, uji lintas browser, dan perbaikan bug.

**Kriteria selesai:**
- Target performa di blueprint bagian 10 tercapai, atau penyimpangannya dicatat dan disetujui.
- Lima pertandingan berturut-turut tanpa crash atau kenaikan memori yang terus-menerus.
- Berjalan di Chrome, Edge, Firefox, dan minimal satu browser smartphone.
- Build produksi berfungsi lewat `npm run preview`.
- README diperbarui sesuai kondisi akhir.

Publikasi ke hosting dilakukan hanya atas permintaan pengguna.

## Milestone 9: Multiplayer online

**Tujuan:** bermain bersama teman, 2 sampai 10 orang, dengan AI mengisi tempat kosong.

**Rancangan:**
- Pembuat room menjadi host. Simulasi hanya berjalan di host, karena sudah terpisah dari tampilan.
- Pemain lain mengirim perintah robot (`move`, `kick`, `fire`, `skill`, dan seterusnya), lalu menerima keadaan pertandingan sekitar 30 kali per detik.
- Sambungan memakai WebRTC antar browser, dengan layanan kecil untuk mempertemukan pemain lewat kode room.
- Setiap orang mengendalikan satu robot tetap. Tombol ganti pemain tidak dipakai di mode ini.

**Kriteria selesai:**
- Empat orang di jaringan berbeda bisa menyelesaikan satu laga.
- Pemain yang terputus digantikan AI dan bisa masuk lagi.
- Gerakan robot sendiri terasa langsung pada ping sampai 120 ms.

**Status:** kode selesai, proyek Firebase terpasang, dan lolos uji dua tab di Firebase sungguhan. Tersisa uji empat orang di jaringan berbeda. Jika WebRTC gagal, data dikirim lewat Realtime Database 10 kali per detik.

## Milestone 10: Skin dan gacha koin

**Tujuan:** alasan untuk terus bermain, tanpa memengaruhi kekuatan.

**Lingkup:** koin dari pertandingan, skin robot, skin bola beserta jejaknya, emote, gacha, dan layar koleksi. Motif senjata menyusul, sedangkan efek gol khusus belum dibuat.

**Aturan:** hanya koin game, peluang ditampilkan, item ganda ditukar menjadi koin, dan item hanya mengubah tampilan.

**Status:** selesai. Angkanya ada di `src/config/cosmetics.js`.
