# Menyiapkan main bareng

Main bareng memakai Firebase paket gratis (Spark), tanpa kartu kredit.

**Proyek `robo-soccer-arena` sudah siap dipakai.** Alamatnya ada di `src/config/firebaseProject.js`, jadi langsung ke langkah 3. Langkah 1 dan 2 hanya perlu jika kamu ingin memakai proyek Firebase lain.

## 1. Buat proyek Firebase

1. Buka [console.firebase.google.com](https://console.firebase.google.com) dan buat proyek baru. Google Analytics tidak diperlukan.
2. Buka **Security > Authentication**, tab **Sign-in method**, lalu nyalakan **Anonymous**.
3. Buka **Databases & Storage > Realtime Database**, lalu **Create database**. Pilih lokasi **Singapore (asia-southeast1)** karena paling dekat dari Indonesia. Lokasi tidak bisa diganti setelahnya. Pilih **Locked mode**.
4. Di tab **Rules**, ganti seluruh isinya dengan isi file `database.rules.json`, lalu **Publish**.
5. Buka **Project settings**, bagian **Your apps**, tambahkan aplikasi **Web**. Firebase menampilkan `firebaseConfig`.

## 2. Isi `.env.local`

Isian ini menggantikan `src/config/firebaseProject.js`. Salin `.env.example` menjadi `.env.local`, lalu isi dari `firebaseConfig`:

| Isi di `.env.local` | Ambil dari |
|---|---|
| `VITE_FIREBASE_API_KEY` | `apiKey` |
| `VITE_FIREBASE_AUTH_DOMAIN` | `authDomain` |
| `VITE_FIREBASE_DATABASE_URL` | `databaseURL`, atau alamat di atas data Realtime Database |
| `VITE_FIREBASE_PROJECT_ID` | `projectId` |
| `VITE_FIREBASE_APP_ID` | `appId` |

Nilai ini memang terlihat di browser pemain. Yang melindungi data adalah aturan di langkah 1.4, jadi jangan lewatkan.

## 3. Coba di laptop sendiri

```bash
npm install
npm run dev
```

Buka game di dua tab. Di tab pertama pilih **Main bareng > Buat ruang**. Di tab kedua masukkan kodenya. Setiap tab dihitung sebagai satu pemain. Taruh kedua tab di jendela terpisah, karena browser menghentikan gambar pada tab yang tertutup.

## 4. Pasang di internet

Teman di luar Wi-Fi rumahmu butuh alamat publik:

```bash
npm run build
npx firebase-tools login
npx firebase-tools deploy
```

Perintah `login` membuka browser untuk masuk dengan akun Google pemilik proyek. Game tersedia di `https://robo-soccer-arena.web.app`. Tombol **Salin tautan** di lobi sudah berisi kode ruang. Setelah mengubah game, jalankan lagi `npm run build` dan `npx firebase-tools deploy`.

## Cara kerjanya

- Pembuat ruang menjadi **host**. Pertandingan dihitung di perangkatnya, jadi pilih orang dengan laptop dan internet terbaik.
- Data permainan dikirim langsung antar pemain (WebRTC). Jika jaringan tidak mengizinkan, yang sering terjadi di data seluler, game otomatis memakai jalur **Lewat server**. Tetap bisa dimainkan, tetapi gerakan robot lain lebih tertinggal.
- Sambungan langsung berarti alamat IP pemain saling terlihat. Bagikan kode hanya kepada orang yang kamu percaya.
- Pemain yang keluar atau terputus digantikan AI, dan bisa masuk lagi dengan kode yang sama.
- Jika host keluar, ruang ditutup untuk semua orang.
- Saat main bareng tidak ada jeda, gerak lambat, tayangan ulang, dan ganti pemain.

## Batas paket gratis

| Batas | Artinya |
|---|---|
| 100 koneksi bersamaan | Sekitar 10 ruang berisi 10 orang |
| 10 GB unduhan database per bulan | Hanya terpakai banyak oleh pemain yang lewat server, kira-kira 1 MB per laga |
| 360 MB hosting per hari | Kira-kira 100 pemain baru per hari, karena game tersimpan di browser setelah dibuka |

## Jika gagal

| Pesan | Periksa |
|---|---|
| Login anonim belum aktif | Langkah 1.2 |
| Firebase menolak akses | Langkah 1.4 |
| Konfigurasi Firebase belum benar | `src/config/firebaseProject.js`, atau `.env.local` jika kamu mengisinya. Lalu hentikan dan jalankan ulang `npm run dev` |
| Main bareng belum disiapkan | Isi `src/config/firebaseProject.js` kosong |
