import { COMMENTARY_MODES, SOUND_LEVELS } from '../config/audio'
import { MUSIC_LEVELS, MUSIC_STYLES } from '../config/music'
import { game } from '../match/game'
import { SWITCH_MODES } from '../match/settings'
import { useGameState } from '../match/useGameState'
import OptionGroup from './OptionGroup'
import ViewSwitcher from './ViewSwitcher'

function Setting({ name, label, options }) {
  const value = useGameState((state) => state[name])
  return <OptionGroup label={label} options={options} value={value} onChange={(next) => game.setOption(name, next)} />
}

/** Pengaturan yang boleh diubah di tengah pertandingan. */
export default function SettingsPanel() {
  const commentary = useGameState((state) => state.commentary)
  const hasVoice = Boolean(useGameState((state) => state.voiceProvider))
  return (
    <>
      <ViewSwitcher />
      <Setting name="sound" label="Suara" options={SOUND_LEVELS} />
      <Setting name="music" label="Musik" options={MUSIC_STYLES} />
      <Setting name="musicLevel" label="Volume" options={MUSIC_LEVELS} />
      <Setting name="commentary" label="Komentar" options={COMMENTARY_MODES} />
      {commentary === 'suara' && !hasVoice && (
        <p className="setting-note">Klip suara komentator belum dibuat, jadi komentar tampil sebagai teks. Caranya ada di docs/SUARA_KOMENTATOR.md.</p>
      )}
      <Setting name="switchMode" label="Ganti" options={SWITCH_MODES} />
    </>
  )
}
