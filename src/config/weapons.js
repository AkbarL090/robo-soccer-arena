/**
 * Senjata mendorong dan menguras baterai. Tidak ada yang menghancurkan robot.
 * Setiap pemain membawa satu senjata selama laga, jadi masing-masing punya kelebihan dan kelemahan.
 * Urutannya dipakai saat mengirim data main bareng, jadi tambahkan senjata baru di paling bawah.
 *
 * kind: bolt = peluru, blast = meledak, hook = menarik. burst: jumlah tembakan AI dalam satu rentetan.
 * flash: jarak nyala api di depan lengan. trace: tebal dan panjang peluru di layar.
 */
export const WEAPONS = {
  serbu: {
    label: 'SR-47', type: 'Senapan serbu', note: 'Seimbang di semua jarak. Hentakannya terasa.',
    kind: 'bolt', speed: 34, radius: 0.09, life: 0.7, damage: 11, push: 1.5, ballPush: 1.8,
    interval: 0.15, magazine: 10, reload: 1.6, spread: 0.026, burst: [3, 5], sound: 'rifle', flash: 0.36, trace: [0.045, 0.5],
  },
  karabin: {
    label: 'KR-16', type: 'Karabin', note: 'Paling teliti di antara senjata otomatis.',
    kind: 'bolt', speed: 38, radius: 0.08, life: 0.7, damage: 9, push: 1.1, ballPush: 1.4,
    interval: 0.14, magazine: 12, reload: 1.6, spread: 0.01, burst: [3, 5], sound: 'carbine', flash: 0.32, trace: [0.04, 0.5],
  },
  smg: {
    label: 'SM-9', type: 'Pistol mitraliur', note: 'Sangat cepat, tetapi melebar dan pendek jaraknya.',
    kind: 'bolt', speed: 28, radius: 0.08, life: 0.38, damage: 6, push: 0.8, ballPush: 1,
    interval: 0.075, magazine: 24, reload: 1.4, spread: 0.055, burst: [6, 10], sound: 'smg', flash: 0.12, trace: [0.035, 0.32],
  },
  gentel: {
    label: 'SG-12', type: 'Shotgun', note: 'Tujuh butir sekaligus. Mematikan dari dekat, sia-sia dari jauh.',
    kind: 'bolt', speed: 26, radius: 0.08, life: 0.3, damage: 8, push: 1.7, ballPush: 1.4, pellets: 7,
    interval: 0.8, magazine: 4, reload: 2.2, spread: 0.1, burst: [1, 2], sound: 'shotgun', flash: 0.34, trace: [0.035, 0.2],
  },
  runduk: {
    label: 'SN-50', type: 'Senapan runduk', note: 'Satu peluru menguras hampir separuh baterai dan merebut bola.',
    kind: 'bolt', speed: 60, radius: 0.08, life: 0.6, damage: 46, push: 4, ballPush: 5,
    interval: 1.15, magazine: 3, reload: 2.4, spread: 0, burst: [1, 1], sound: 'sniper', flash: 0.52, trace: [0.04, 1.3],
  },
  mesin: {
    label: 'MG-60', type: 'Senapan mesin', note: 'Isi paling banyak. Isi ulangnya juga paling lama.',
    kind: 'bolt', speed: 32, radius: 0.09, life: 0.6, damage: 6.4, push: 1.2, ballPush: 1.4,
    interval: 0.1, magazine: 40, reload: 3.6, spread: 0.056, burst: [8, 14], sound: 'machineGun', flash: 0.4, trace: [0.045, 0.42],
  },
  dorong: {
    label: 'GL-6', type: 'Pelontar granat', note: 'Ledakannya mementalkan lawan dan bola.',
    kind: 'blast', speed: 17, radius: 0.2, life: 1.6, damage: 30, push: 8, ballPush: 9,
    blast: 2.6, interval: 0.55, magazine: 2, reload: 2.6, spread: 0, burst: [1, 2], sound: 'cannon', flash: 0.24, trace: [0.13, 0.17],
  },
  roket: {
    label: 'RK-7', type: 'Peluncur roket', note: 'Ledakan terbesar. Hanya satu roket, lalu isi ulang lama.',
    kind: 'blast', speed: 15, radius: 0.18, life: 1.8, damage: 55, push: 10, ballPush: 11,
    blast: 3.3, interval: 0.8, magazine: 1, reload: 3.4, spread: 0, burst: [1, 1], sound: 'rocket', flash: 0.4, trace: [0.09, 0.32],
  },
  magnet: {
    label: 'KM-3', type: 'Kait magnet', note: 'Menarik bola bebas atau lawan ke arahmu.',
    kind: 'hook', range: 11, width: 0.75, damage: 10, push: 9, ballPush: 13,
    interval: 0.6, magazine: 1, reload: 2.8, spread: 0, burst: [1, 1], sound: 'hook', flash: 0.2,
  },
  pulsa: {
    label: 'PL-2', type: 'Senapan pulsa', note: 'Laras ganda berenergi. Ringan dan cepat diisi ulang.',
    kind: 'bolt', speed: 30, radius: 0.09, life: 0.8, damage: 8, push: 1.3, ballPush: 1.6,
    interval: 0.13, magazine: 12, reload: 1.1, spread: 0.018, burst: [3, 6], sound: 'pulse', flash: 0.18, trace: [0.05, 0.48],
  },
}
export const WEAPON_IDS = Object.keys(WEAPONS)
export const DEFAULT_WEAPON = 'serbu'
/** Senjata robot AI, dari kiper sampai nomor 5. */
export const HOME_WEAPONS = {
  A: ['gentel', 'serbu', 'magnet', 'karabin', 'mesin'],
  B: ['gentel', 'karabin', 'dorong', 'smg', 'runduk'],
}
/** Magazen penuh lagi tanpa jeda jika tidak menembak selama ini. */
export const REST_REFILL = 2.5
/** Jangkauan senjata dalam meter. */
export const weaponReach = ({ kind, range, speed, life }) => (kind === 'hook' ? range : speed * life)

export const BATTERY = {
  max: 100,
  regenDelay: 3.5,
  regen: 16,
  offlineTime: 3,
  rebootShield: 1.5,
  keeperArmor: 0.55,
  // Hantaman sekuat ini membuat pembawa bola kehilangan bola.
  dropDamage: 20,
}

/** Energi skill terisi pelan, dan lebih cepat dari permainan yang bagus. hit: per satu poin baterai lawan. */
export const ENERGY = { max: 100, start: 30, perSecond: 2.6, hit: 0.3, knockout: 18, pass: 6, tackle: 14, save: 18 }

export const SKILLS = {
  dash: { label: 'Dash', cost: 30, time: 0.2, speed: 11 },
  perisai: { label: 'Perisai', cost: 45, time: 2.6 },
  petir: { label: 'Tendangan Petir', cost: 65, time: 6, speed: 21.5, chargedTime: 1.1, damage: 25, push: 7 },
}

export const GAME_MODES = {
  senjata: { label: 'Bola + senjata' },
  klasik: { label: 'Klasik' },
}
export const TEAM_SIZES = { 3: { label: '3 vs 3' }, 5: { label: '5 vs 5' } }
