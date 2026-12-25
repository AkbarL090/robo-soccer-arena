/** Barang koleksi. Semuanya hanya mengubah tampilan, tidak ada yang membuat robot lebih kuat. */

export const RARITIES = {
  biasa: { label: 'Biasa', chance: 55, refund: 20, color: '#b4bcc6' },
  langka: { label: 'Langka', chance: 30, refund: 40, color: '#5aa9ff' },
  epik: { label: 'Epik', chance: 12, refund: 80, color: '#c77bff' },
  legendaris: { label: 'Legendaris', chance: 3, refund: 150, color: '#ffc23d' },
}

/** Koin hanya didapat dari bermain. Tidak ada jalur uang sungguhan. */
export const GACHA = {
  price: 100,
  startCoins: 300,
  // Paling lambat pada tarikan ke-10, hasilnya pasti Epik atau Legendaris.
  guaranteeAt: 10,
  guaranteed: ['epik', 'legendaris'],
}

export const REWARDS = { menang: 100, seri: 60, kalah: 40, goal: 10, maxGoals: 5 }

export const DEFAULT_SKIN = 'seragam'
export const DEFAULT_BALL = 'klasik'

export const SKINS = {
  seragam: { label: 'Seragam tim', note: 'Warna asli timmu.' },
  karat: { label: 'Besi Karat', rarity: 'biasa', note: 'Lama di gudang, masih sanggup lari.' },
  rimba: { label: 'Loreng Rimba', rarity: 'biasa', note: 'Pelat loreng hijau tua.' },
  beton: { label: 'Cor Beton', rarity: 'biasa', note: 'Abu-abu proyek dengan pita kuning.' },
  toska: { label: 'Toska', rarity: 'biasa', note: 'Hijau laut dengan garis putih.' },
  proyek: { label: 'Alat Berat', rarity: 'langka', note: 'Kuning ekskavator, lengkap dengan lampu putar.' },
  macan: { label: 'Macan', rarity: 'langka', note: 'Belang hitam dan sepasang telinga.' },
  kawung: { label: 'Batik Kawung', rarity: 'langka', note: 'Motif kawung krem di atas cokelat soga.' },
  angkot: { label: 'Angkot', rarity: 'langka', note: 'Lampu depan, kaca spion, siap ngetem.' },
  merak: { label: 'Merak', rarity: 'epik', note: 'Kipas bulu terbuka di punggung.' },
  kumbang: { label: 'Kumbang Tanduk', rarity: 'epik', note: 'Cangkang mengilap dan tanduk besar.' },
  neon: { label: 'Neon Malam', rarity: 'epik', note: 'Rangka hitam, garisnya menyala sewarna tim.' },
  merapi: { label: 'Merapi', rarity: 'legendaris', note: 'Batu vulkanik dengan retakan lava.' },
  sultan: { label: 'Sultan', rarity: 'legendaris', note: 'Emas, mahkota, dan jubah merah.' },
}

export const BALLS = {
  klasik: { label: 'Klasik', note: 'Putih dengan pelat gelap.' },
  karet: { label: 'Karet Oranye', rarity: 'biasa', note: 'Terang, mudah dilihat dari jauh.' },
  plastik: { label: 'Bola Plastik', rarity: 'biasa', note: 'Bola lapangan kampung, hijau putih.' },
  takraw: { label: 'Takraw', rarity: 'biasa', note: 'Anyaman rotan.' },
  semangka: { label: 'Semangka', rarity: 'langka', note: 'Jangan dibelah.' },
  disko: { label: 'Bola Disko', rarity: 'langka', note: 'Kaca kecil yang berkilau saat berputar.' },
  planet: { label: 'Planet Biru', rarity: 'langka', note: 'Laut, daratan, dan awan.' },
  lava: { label: 'Bola Lava', rarity: 'epik', note: 'Menyala, dengan jejak api.', trail: '#ff5a1c' },
  kutub: { label: 'Es Kutub', rarity: 'epik', note: 'Es retak, dengan jejak biru dingin.', trail: '#7fe6ff' },
  supernova: { label: 'Supernova', rarity: 'legendaris', note: 'Pusaran bintang, dengan jejak ungu.', trail: '#c26bff' },
}

export const EMOTES = {
  lambai: { label: 'Lambai', note: 'Halo ke penonton.', duration: 2.2 },
  hormat: { label: 'Membungkuk', rarity: 'biasa', note: 'Terima kasih, terima kasih.', duration: 2 },
  otot: { label: 'Pamer Otot', rarity: 'biasa', note: 'Motor servo dua belas volt.', duration: 2.6 },
  tepuk: { label: 'Tepuk Tangan', rarity: 'biasa', note: 'Pelan saja, biar terasa.', duration: 2.4 },
  koplo: { label: 'Joget Koplo', rarity: 'langka', note: 'Pinggul jalan sendiri.', duration: 4 },
  pesawat: { label: 'Pesawat', rarity: 'langka', note: 'Lengan jadi sayap.', duration: 3 },
  kaku: { label: 'Tari Robot', rarity: 'langka', note: 'Patah-patah, sesuai bidangnya.', duration: 3.6 },
  gasing: { label: 'Gasing', rarity: 'epik', note: 'Berputar kencang di tempat.', duration: 2.4 },
  pushup: { label: 'Push-up', rarity: 'epik', note: 'Turun, hitung lima kali.', duration: 4.4 },
  salto: { label: 'Salto', rarity: 'legendaris', note: 'Satu putaran penuh ke belakang.', duration: 1.5 },
}

/** Motif cat senjata. Satu motif cocok untuk semua senjata. */
export const FINISHES = {
  standar: { label: 'Standar', note: 'Warna asli tiap senjata.' },
  gurun: { label: 'Loreng Gurun', rarity: 'biasa', note: 'Cokelat pasir, cocok di Pantai Senja.' },
  hutan: { label: 'Loreng Hutan', rarity: 'biasa', note: 'Hijau dan cokelat tua.' },
  karbon: { label: 'Serat Karbon', rarity: 'biasa', note: 'Anyaman hitam yang rapi.' },
  jingga: { label: 'Jingga Proyek', rarity: 'biasa', note: 'Garis serong seperti pembatas jalan.' },
  parang: { label: 'Batik Parang', rarity: 'langka', note: 'Motif parang di atas biru indigo.' },
  digital: { label: 'Loreng Digital', rarity: 'langka', note: 'Kotak-kotak kecil abu-abu dan biru laut.' },
  es: { label: 'Retak Es', rarity: 'langka', note: 'Putih kebiruan dengan garis retakan.' },
  coretan: { label: 'Coretan Kampus', rarity: 'langka', note: 'Penuh stiker dan cat semprot.' },
  naga: { label: 'Sisik Naga', rarity: 'epik', note: 'Sisik merah bertepi emas.' },
  sirkuit: { label: 'Jalur Sirkuit', rarity: 'epik', note: 'Papan sirkuit yang jalurnya menyala.' },
  emas: { label: 'Emas Batangan', rarity: 'legendaris', note: 'Berkilau dari popor sampai laras.' },
  lahar: { label: 'Lahar', rarity: 'legendaris', note: 'Batu hitam dengan retakan membara.' },
}
export const DEFAULT_FINISH = 'standar'

/** Tiga tombol emote saat bermain. */
export const EMOTE_KEYS = ['T', 'G', 'B']
export const DEFAULT_EMOTES = ['lambai', null, null]

export const KINDS = {
  skin: { label: 'Skin', items: SKINS, starter: DEFAULT_SKIN },
  bola: { label: 'Bola', items: BALLS, starter: DEFAULT_BALL },
  senjata: { label: 'Motif senjata', items: FINISHES, starter: DEFAULT_FINISH },
  emote: { label: 'Emote', items: EMOTES, starter: DEFAULT_EMOTES[0] },
}

/** Semua barang yang bisa keluar dari gacha. */
export const PRIZES = Object.entries(KINDS).flatMap(([kind, { items }]) =>
  Object.entries(items)
    .filter(([, item]) => item.rarity)
    .map(([id, { rarity }]) => ({ kind, id, rarity })),
)
