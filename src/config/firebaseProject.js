/**
 * Alamat proyek Firebase milik game ini.
 *
 * Semua nilai di sini memang bersifat publik: browser setiap pemain harus mengetahuinya
 * untuk menyambung. Yang menjaga datanya adalah aturan di `database.rules.json`, bukan
 * kerahasiaan nilai ini. Kunci rahasia (ElevenLabs, Gemini, akun layanan) JANGAN ditaruh
 * di sini; tempatnya di `.env.local`.
 */
export const FIREBASE_PROJECT = {
  apiKey: 'AIzaSyBiJe_oRuNtNg_LXy1q9TUTG6MwjVAO7i4',
  authDomain: 'robo-soccer-arena.firebaseapp.com',
  databaseURL: 'https://robo-soccer-arena-default-rtdb.asia-southeast1.firebasedatabase.app',
  projectId: 'robo-soccer-arena',
  appId: '1:141157882175:web:ed129c4f7d479d5af6db8a',
}
