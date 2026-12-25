import { DEFAULT_DIFFICULTY, DIFFICULTIES } from '../config/ai'
import { ARENAS, DEFAULT_ARENA } from '../config/arenas'
import { CAMERA_MODES } from '../config/camera'
import { QUALITY_OPTIONS } from '../config/quality'
import { COMMENTARY_MODES, SOUND_LEVELS } from '../config/audio'
import { MUSIC_LEVELS, MUSIC_STYLES } from '../config/music'
import { DEFAULT_WEAPON, GAME_MODES, TEAM_SIZES, WEAPONS } from '../config/weapons'

export const SWITCH_MODES = { manual: { label: 'Manual' }, otomatis: { label: 'Otomatis saat bertahan' } }

const KEY = 'robo-soccer-arena'
const OPTIONS = {
  mode: GAME_MODES,
  weapon: WEAPONS,
  teamSize: TEAM_SIZES,
  arena: ARENAS,
  difficulty: DIFFICULTIES,
  cameraMode: CAMERA_MODES,
  qualityChoice: QUALITY_OPTIONS,
  sound: SOUND_LEVELS,
  commentary: COMMENTARY_MODES,
  music: MUSIC_STYLES,
  musicLevel: MUSIC_LEVELS,
  switchMode: SWITCH_MODES,
}
const DEFAULTS = {
  mode: 'senjata',
  weapon: DEFAULT_WEAPON,
  teamSize: '3',
  arena: DEFAULT_ARENA,
  difficulty: DEFAULT_DIFFICULTY,
  cameraMode: 'ikuti',
  qualityChoice: 'otomatis',
  sound: 'penuh',
  commentary: 'suara',
  music: 'indonesia',
  musicLevel: 'sedang',
  switchMode: 'manual',
}

export const isValidOption = (key, value) => Boolean(OPTIONS[key]) && Object.hasOwn(OPTIONS[key], value)

/** Pilihan pengguna dari kunjungan sebelumnya. Nilai yang tidak dikenal diabaikan. */
export function loadSettings() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY)) ?? {}
    const valid = Object.entries(saved).filter(([key, value]) => isValidOption(key, value))
    return { ...DEFAULTS, ...Object.fromEntries(valid) }
  } catch {
    return DEFAULTS
  }
}

export function saveSettings(state) {
  const chosen = Object.fromEntries(Object.keys(OPTIONS).map((key) => [key, state[key]]))
  try {
    localStorage.setItem(KEY, JSON.stringify(chosen))
  } catch {
    // Penyimpanan bisa diblokir browser. Pengaturan tetap berlaku untuk sesi ini.
  }
}
