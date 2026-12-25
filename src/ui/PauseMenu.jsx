import { game } from '../match/game'
import { useGameState } from '../match/useGameState'
import ControlsGuide from './ControlsGuide'
import FullscreenButton from './FullscreenButton'
import Maker from './Maker'
import SettingsPanel from './SettingsPanel'

export default function PauseMenu({ touch }) {
  const mode = useGameState((state) => state.mode)
  const online = useGameState((state) => state.online)
  return (
    <div className="overlay">
      <section className="dialog" role="dialog" aria-modal="true" aria-labelledby="pause-title">
        <h2 id="pause-title">{online ? 'Menu' : 'Jeda'}</h2>
        {online && <p>Pertandingan tetap berjalan untuk semua pemain.</p>}
        <button type="button" className="primary" autoFocus onClick={() => game.setPaused(false)}>
          Lanjutkan
        </button>
        <div className="dialog-actions">
          {online?.isHost && (
            <button type="button" onClick={() => game.backToLobby()}>
              Akhiri, ke lobi
            </button>
          )}
          {!online && (
            <button type="button" onClick={() => game.start()}>
              Ulangi dari awal
            </button>
          )}
          <button type="button" onClick={() => game.toMenu()}>
            {online ? 'Keluar ruang' : 'Ke menu'}
          </button>
        </div>
        {touch && <FullscreenButton />}
        <SettingsPanel />
        <ControlsGuide touch={touch} hasWeapons={mode === 'senjata'} />
        <Maker />
      </section>
    </div>
  )
}
