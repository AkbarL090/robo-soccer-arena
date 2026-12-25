import { QUALITY_OPTIONS } from '../../config/quality'
import { game } from '../../match/game'
import { useGameState } from '../../match/useGameState'
import ControlsGuide from '../ControlsGuide'
import OptionGroup from '../OptionGroup'
import SettingsPanel from '../SettingsPanel'
import SlowGraphicsNotice from '../SlowGraphicsNotice'
import MenuArt from './MenuArt'
import OwnMusicPanel from './OwnMusicPanel'

export default function SettingsScreen({ graphics, touch }) {
  const mode = useGameState((state) => state.mode)
  const music = useGameState((state) => state.music)
  const qualityChoice = useGameState((state) => state.qualityChoice)
  return (
    <div className="settings-screen">
      <section className="settings-list">
        <MenuArt kind="atur" />
        <SettingsPanel />
        <OptionGroup label="Grafis" options={QUALITY_OPTIONS} value={qualityChoice} onChange={(value) => game.setOption('qualityChoice', value)} />
        {graphics.software && <SlowGraphicsNotice />}
        <p className="gpu-name">Kartu grafis: {graphics.name}</p>
      </section>
      {music === 'sendiri' && <OwnMusicPanel />}
      <section>
        <h2>Kontrol</h2>
        <ControlsGuide touch={touch} hasWeapons={mode === 'senjata'} />
      </section>
    </div>
  )
}
