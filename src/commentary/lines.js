/**
 * Kalimat komentator, dipakai oleh game dan oleh skrip pembuat suara (scripts/generate-voice.mjs).
 * {n}: nama robot, {l}: nama robot lawan, {t}: nama tim. Satu kalimat memakai paling banyak satu jenis tanda,
 * karena setiap isinya menjadi satu klip suara. Urutan baris menentukan nama berkas:
 * tambahkan kalimat baru di akhir daftar, supaya klip lama tetap cocok.
 *
 * Tulisan dalam [kurung siku] adalah arahan gaya untuk pengisi suara AI dan tidak tampil di layar.
 */
export const LINES = {
  mulai: [
    '[excited] Selamat datang di Robo Soccer Arena! Wah, tribun penuh sesak, Bung!',
    '[excited] Halo pencinta bola robot! Peluit sebentar lagi berbunyi. Siap-siap!',
    '[excited] Baterai penuh, senjata siap! Ini dia laga yang kita tunggu-tunggu!',
  ],
  mulaiKlasik: ['[excited] Halo, Bung! Kali ini tanpa senjata. Murni adu kaki!', '[excited] Kita mulai! Siapa yang bakal bawa pulang kemenangan?'],
  gol: [
    '[shouting] GOOOOOL! GOL, GOL, GOL! {n}! {n}!',
    '[shouting] {n}... dan... GOOOOOL! Luar biasa!',
    '[shouting] GOOOOOL! Aduh, aduh, aduh! Cantik sekali golnya, Bung!',
    '[shouting] Masuk, masuk, MASUK! GOOOOOL!',
  ],
  golSamakan: ['[shouting] GOOOL! Sama kuat! [excited] Makin panas laga ini, Bung!', '[excited] Waduh, disamakan! Kacau, kacau! Seru sekali ini!'],
  golUnggulJauh: ['[laughing] Pesta gol, Bung! {t} sudah tidak ada obatnya!', '[shouting] GOOOL lagi! [laughing] Kasihan kipernya, pusing tujuh keliling!'],
  bunuhDiri: ['[gasps] Aduh... aduh! Masuk gawang sendiri, Bung!', '[laughing] Lho, lho, lho! Itu gawang sendiri, kawan!'],
  petir: ['[shouting] Tendangan petir, {n}! AWAS!', '[shouting] Waduh, petir! Minggir semua, MINGGIR!'],
  simpan: [
    '[excited] Ditepis {n}! Gila, refleksnya!',
    '[excited] Tidak bisa lewat! {n} jadi tembok!',
    '[laughing] Penyelamatan gemilang! Kipernya sarapan apa tadi pagi?',
  ],
  tiang: ['[gasps] Aduuuh! Kena tiang, Bung!', '[shouting] Tiang! TIANG! Sedikit lagi itu!'],
  tumbang: ['[excited] {l} mati daya! Habis baterainya!', '[laughing] Korslet, Bung! Satu robot tumbang!', '[excited] Kena telak! Langsung padam!'],
  tumbangKiper: ['[shouting] Kiper {l} tumbang! Gawang KOSONG!', '[shouting] Kosong, kosong, KOSONG! Tembak, Bung!'],
  beruntun: ['[shouting] {n} mengamuk! Tidak ada yang selamat!', '[excited] Ampun! Siapa yang berani melawan dia?'],
  tackle: ['[excited] Direbut {n}! Bersih!', '[excited] Eits, dicolong bolanya!'],
  tahanPetir: ['[shouting] DITAHAN! Petirnya ditahan! Gila, gila!'],
  serangan: ['[tense] {n}... {n} maju... bahaya ini, Bung!', '[tense] Sudah dekat gawang... awas... awas...'],
  santai: [
    '[casual] Bola di kaki {n}.',
    '[casual] {t} pelan-pelan membangun serangan.',
    '[casual] Sabar, sabar... cari celah dulu.',
    '[excited] Penonton mulai berdiri, Bung!',
    '[casual] Masih saling intip, belum ada yang mau mengalah.',
  ],
  semenit: ['[tense] Satu menit lagi, Bung! Satu menit!'],
  sepuluh: ['[shouting] Sepuluh detik terakhir! Ayo, AYO!', '[tense] Waktunya mau habis, Bung! Cepat, cepat!'],
  menang: ['[shouting] Selesai! {t} MENANG! Luar biasa, Bung!', '[excited] Peluit panjang! Kemenangan manis buat {t}!'],
  seri: ['[excited] Selesai! Sama kuat, Bung! Adil lah ini!'],
}

/** Kejadian yang pelakunya selalu kiper, jadi klipnya cukup untuk nama kiper. */
export const KEEPER_LINES = ['simpan', 'tumbangKiper']
