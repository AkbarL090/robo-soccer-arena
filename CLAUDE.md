# CLAUDE.md

Panduan kerja untuk Claude dan kontributor di repo ini. Baca file ini sebelum mengubah apa pun.

## Proyek

ROBO SOCCER ARENA 3D adalah game sepak bola robot humanoid 3 vs 3 dan 5 vs 5 berbasis browser, untuk laptop dan smartphone.

Stack: React, Vite, JavaScript (bukan TypeScript), Three.js, React Three Fiber (R3F), Drei, Rapier, Firebase (main bareng).

## Dokumen acuan

| File | Isi | Kapan dibaca |
|---|---|---|
| `docs/PROJECT_BLUEPRINT.md` | Spesifikasi game, angka desain, arsitektur | Sebelum menulis kode |
| `docs/DEVELOPMENT_ROADMAP.md` | Lingkup dan kriteria selesai tiap milestone | Sebelum memulai milestone |
| `docs/TASKS.md` | Checklist dan status terkini | Awal dan akhir setiap sesi |

Jika dokumen saling bertentangan, urutan prioritasnya: instruksi pengguna, blueprint, roadmap, tasks. Laporkan pertentangan itu, jangan diam-diam memilih.

## Aturan wajib

1. **Satu milestone pada satu waktu.** Jangan mengerjakan fitur milestone berikutnya.
2. **Tunggu persetujuan pengguna** sebelum memulai setiap milestone, termasuk Milestone 1.
3. **Jangan menghapus file yang sudah ada** tanpa persetujuan. Mengganti isi `App.jsx` dan CSS bawaan template boleh jika tercantum di tasks milestone aktif.
4. **Jangan mengubah konfigurasi** (`package.json`, `vite.config.js`, `eslint.config.js`) tanpa alasan. Jelaskan alasannya sebelum mengubah.
5. **Jangan menambah atau memperbarui dependency** tanpa persetujuan.
6. **Jangan mengklaim sesuatu berfungsi jika belum diuji.** Sebutkan apa yang diuji dan apa yang belum.
7. Jangan memakai logo, nama, atau desain robot milik merek nyata. Semua aset harus orisinal atau berlisensi bebas, dan sumbernya dicatat di README.

## Perintah

```bash
npm install      # pasang dependency
npm run dev      # server pengembangan
npm run lint     # cek ESLint
npm run build    # build produksi ke dist/
npm run preview  # coba hasil build
npm run voice    # buat klip suara komentator
```

Milestone dianggap selesai hanya jika `lint` dan `build` lolos, dan game sudah dicoba di browser tanpa error di console.

## Konvensi kode

- Komponen React: `PascalCase.jsx`, satu komponen utama per file. Hook: `useNamaHook.js`. Logika murni: `camelCase.js`.
- Kode dan nama variabel dalam bahasa Inggris. Komentar dan dokumen dalam bahasa Indonesia.
- Angka desain (ukuran, kecepatan, warna, durasi) hanya di `src/config/`. Jangan menulis angka gameplay langsung di komponen.
- Aturan game dan keputusan AI ditulis sebagai fungsi murni tanpa React, supaya mudah diuji.
- Struktur folder mengikuti blueprint bagian 9. Buat folder hanya saat dibutuhkan.

## Konvensi dunia 3D

- 1 unit = 1 meter. Sumbu Y ke atas. Titik (0, 0, 0) adalah tengah lapangan di permukaan rumput.
- Panjang lapangan pada sumbu X, lebar pada sumbu Z.
- Tim A mempertahankan gawang di X negatif dan menyerang ke X positif. Tim B sebaliknya.
- Robot yang tidak dirotasi menghadap +Z.

## Aturan performa R3F dan Rapier

- Jangan memanggil `setState` di dalam `useFrame`. Ubah objek lewat `ref`.
- Jangan membuat objek baru (`new Vector3()` dan sejenisnya) setiap frame. Pakai ulang objek.
- Kalikan gerakan non-fisika dengan `delta`, supaya kecepatannya sama di 30 dan 60 FPS.
- Gerakkan rigid body lewat API Rapier (velocity atau impulse), bukan dengan mengubah `position` mesh.
- Pakai collider sederhana (box, capsule, ball). Jangan memakai trimesh untuk robot.
- Benda diam di stadion dimasukkan ke `StaticBatch`, yang memanggang cahaya ke warna vertex. Jangan menambah lampu baru untuk stadion.
- Simulasi (`src/match/simulation.js`, `src/ai/`, `src/ball/actions.js`) tidak boleh mengimpor React atau Three.js.
- Suara dan efek hanya bereaksi terhadap kejadian simulasi. Jangan memanggilnya dari dalam `src/match/simulation.js`.
- Perubahan pada `src/match/simulation.js` atau data robot yang tampil di layar harus diikuti di `src/net/codec.js`, supaya tamu main bareng melihat hal yang sama.
- Kunci API rahasia tidak boleh memakai awalan `VITE_` dan tidak boleh diimpor dari `src/`.
- Barang koleksi hanya boleh mengubah tampilan. Bahu, sabuk, lutut, dan visor robot tetap sewarna tim di semua skin.
- Senjata baru ditambahkan di urutan paling bawah `WEAPONS`, karena nomornya dipakai data main bareng. Bentuk dan namanya rancangan sendiri, bukan merek nyata. Bagian yang bisa dicat masuk lapisan `cover` di `src/robot/weaponModel.js`.
- Koin hanya dari bermain, tanpa uang sungguhan, dan angka peluang di layar harus sama dengan `src/config/cosmetics.js`.
- Ukuran kontrol sentuh memakai `--small`, `--main`, dan `--stick` di `src/App.css`, yang mengikuti tinggi layar. Uji juga di 800 x 270, karena bilah browser ponsel memakan banyak tempat.
- Pakai instancing untuk objek berulang seperti kursi dan lampu.
- State yang jarang berubah (skor, fase pertandingan) boleh di React. Posisi, kecepatan, dan input tidak.

## Alur kerja sesi

1. Baca `docs/TASKS.md` dan pastikan milestone aktif sudah disetujui.
2. Periksa file yang akan diubah.
3. Kerjakan task secara berurutan dalam langkah kecil.
4. Jalankan lint, build, dan uji di browser.
5. Perbarui `docs/TASKS.md`. Centang hanya yang benar-benar selesai dan diuji.
6. Laporkan hasil, masalah yang tersisa, dan cara mencobanya. Lalu berhenti dan tunggu persetujuan.
