/** Semua lagu bawaan dibuat khusus untuk game ini, jadi aman ikut dipasang di internet. */
const FOLDER = '/music'
const track = (title, file) => ({ title, url: `${FOLDER}/${file}.mp3` })

export const MUSIC_STYLES = {
  mati: { label: 'Mati' },
  indonesia: { label: 'Koplo' },
  inggris: { label: 'Rock' },
  sendiri: { label: 'Laguku' },
}
export const MUSIC_LEVELS = {
  pelan: { label: 'Pelan', gain: 0.3 },
  sedang: { label: 'Sedang', gain: 0.6 },
  keras: { label: 'Keras', gain: 1 },
}

export const BUILT_IN = {
  indonesia: {
    menu: [track('Goyang Tribun', 'goyang-tribun')],
    siapkan: [track('Rental Sore', 'rental-sore')],
    gol: [track('Gol Koplo', 'gol-koplo')],
  },
  inggris: {
    menu: [track('Lampu Stadion', 'lampu-stadion')],
    siapkan: [track('Papan Taktik', 'papan-taktik')],
    gol: [track('Gol Rock', 'gol-rock')],
  },
}

/** Tempat lagu diputar. Lagu pemain bisa ditaruh di salah satunya. */
export const MUSIC_SLOTS = {
  menu: { label: 'Menu utama' },
  siapkan: { label: 'Siapkan laga' },
  gol: { label: 'Gol dan kemenangan' },
}

/** Dalam detik. Lagu gol hanya dipotong sebentar supaya tidak menutupi pertandingan. */
export const MUSIC_TIMING = { fade: 0.7, sting: 8, stingFade: 1.2 }
