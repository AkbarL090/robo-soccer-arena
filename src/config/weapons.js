/** Senjata mendorong dan menguras baterai. Tidak ada yang menghancurkan robot. */
export const WEAPONS = {
  pulsa: {
    label: 'Pulsa', kind: 'bolt', speed: 30, radius: 0.09, life: 0.8, damage: 8, push: 1.3, ballPush: 1.6,
    interval: 0.13, magazine: 12, reload: 1.4, spread: 0.018,
  },
  dorong: {
    label: 'Meriam Dorong', kind: 'blast', speed: 17, radius: 0.2, life: 1.6, damage: 24, push: 8, ballPush: 9,
    blast: 2.6, interval: 0.55, magazine: 2, reload: 2.6, spread: 0,
  },
  magnet: {
    label: 'Kait Magnet', kind: 'hook', range: 11, width: 0.75, damage: 8, push: 9, ballPush: 13,
    interval: 0.6, magazine: 1, reload: 3.4, spread: 0,
  },
}
export const WEAPON_IDS = Object.keys(WEAPONS)
export const HOME_WEAPONS = ['dorong', 'pulsa', 'magnet', 'pulsa', 'dorong']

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

/** Energi skill terisi pelan, dan lebih cepat dari permainan yang bagus. */
export const ENERGY = { max: 100, start: 30, perSecond: 2.6, hit: 2.5, knockout: 18, pass: 6, tackle: 14, save: 18 }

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
