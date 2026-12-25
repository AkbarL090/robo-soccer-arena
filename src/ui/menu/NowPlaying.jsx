import { game } from '../../match/game'
import { useGameState } from '../../match/useGameState'

export default function NowPlaying() {
  const song = useGameState((state) => state.song)
  if (!song) return null
  return (
    <div className="now-playing" key={song}>
      <span aria-hidden="true">♪</span>
      <p>{song}</p>
      <button type="button" onClick={() => game.music.next()}>
        Lagu lain
      </button>
    </div>
  )
}
