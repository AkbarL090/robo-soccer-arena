import { DIFFICULTIES } from '../../config/ai'
import { ARENAS } from '../../config/arenas'
import { SKINS } from '../../config/cosmetics'
import { GAME_MODES, TEAM_SIZES } from '../../config/weapons'
import { game } from '../../match/game'
import { useGameState } from '../../match/useGameState'
import SlowGraphicsNotice from '../SlowGraphicsNotice'
import Maker from '../Maker'
import VoiceCredit from '../VoiceCredit'
import MenuArt from './MenuArt'

export default function HomeScreen({ graphics }) {
  const mode = useGameState((state) => state.mode)
  const teamSize = useGameState((state) => state.teamSize)
  const difficulty = useGameState((state) => state.difficulty)
  const arena = useGameState((state) => state.arena)
  const { coins, equipped } = useGameState((state) => state.collection)

  return (
    <div className="home">
      {graphics.software && <SlowGraphicsNotice />}
      <nav className="tiles" aria-label="Menu utama">
        <button type="button" className="tile tile-main" autoFocus onClick={() => game.go('tanding')}>
          <strong>Tanding</strong>
          <span>
            {TEAM_SIZES[teamSize].label}, {GAME_MODES[mode].label.toLowerCase()}, lawan {DIFFICULTIES[difficulty].label.toLowerCase()}
          </span>
        </button>
        <button type="button" className="tile tile-art" onClick={() => game.go('bareng')}>
          <MenuArt kind="bareng" />
          <strong>Main bareng</strong>
          <span>2 sampai 10 orang lewat kode ruang</span>
        </button>
        <button type="button" className="tile tile-photo" style={{ backgroundImage: `url(/arena/${arena}.jpg)` }} onClick={() => game.go('tanding')}>
          <strong>{ARENAS[arena].label}</strong>
          <span>Ganti lapangan</span>
        </button>
        <button type="button" className="tile tile-art" onClick={() => game.go('koleksi')}>
          <MenuArt kind="koleksi" />
          <strong>Koleksi</strong>
          <span>
            {coins.toLocaleString('id-ID')} koin, skin {SKINS[equipped.skin].label}
          </span>
        </button>
        <button type="button" className="tile tile-art" onClick={() => game.go('atur')}>
          <MenuArt kind="atur" />
          <strong>Pengaturan</strong>
          <span>Kontrol, musik, suara, grafis</span>
        </button>
      </nav>
      <footer className="home-footer">
        <VoiceCredit />
        <Maker />
      </footer>
    </div>
  )
}
