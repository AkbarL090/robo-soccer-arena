import { game } from '../match/game'
import { resultOf } from '../match/rules'
import { useGameState } from '../match/useGameState'

const TITLES = { A: 'Tim A menang', B: 'Tim B menang', seri: 'Seri' }

const REASONS = { menang: 'menang', seri: 'seri', kalah: 'tetap bertanding' }

function Reward() {
  const reward = useGameState((state) => state.reward)
  const coins = useGameState((state) => state.collection.coins)
  if (!reward) return null
  const { result, goals } = reward
  return (
    <p className="reward">
      <b>+{reward.coins} koin</b>
      <span>
        {REASONS[result]}
        {goals > 0 && `, ${goals} gol`}. Total {coins.toLocaleString('id-ID')} koin.
      </span>
    </p>
  )
}

export default function ResultScreen() {
  const score = useGameState((state) => state.score)
  const online = useGameState((state) => state.online)
  const isGuest = online && !online.isHost
  return (
    <div className="overlay">
      <section className="dialog result" role="dialog" aria-modal="true" aria-labelledby="result-title">
        <h2 id="result-title">{TITLES[resultOf(score)]}</h2>
        <p className="result-score">
          <span className="result-a">{score.A}</span>
          <span className="result-b">{score.B}</span>
        </p>
        <Reward />
        {isGuest ? (
          <p role="status">Menunggu host memulai laga berikutnya.</p>
        ) : (
          <button type="button" className="primary" autoFocus onClick={() => game.start()}>
            Main lagi
          </button>
        )}
        <div className="dialog-actions">
          {online?.isHost && (
            <button type="button" onClick={() => game.backToLobby()}>
              Ke lobi
            </button>
          )}
          <button type="button" onClick={() => game.toMenu()}>
            {online ? 'Keluar ruang' : 'Ke menu'}
          </button>
        </div>
      </section>
    </div>
  )
}
