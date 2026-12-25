import { useEffect } from 'react'
import { game } from '../../match/game'
import Maker from '../Maker'
import { enterFullscreen } from '../fullscreen'

/** Layar pembuka. Browser baru mengizinkan musik setelah pemain menekan sesuatu. */
export default function TitleScreen({ touch }) {
  useEffect(() => {
    const start = (event) => {
      if (event.repeat || event.ctrlKey || event.altKey || event.metaKey) return
      event.preventDefault()
      game.openMenu()
    }
    window.addEventListener('keydown', start)
    return () => window.removeEventListener('keydown', start)
  }, [])
  const start = () => {
    // Bilah alamat memakan sepertiga layar ponsel mendatar.
    if (touch) enterFullscreen()
    game.openMenu()
  }
  return (
    <section className="title-screen" onClick={start}>
      <h1 className="wordmark">
        Robo Soccer <span>Arena</span>
      </h1>
      <button type="button" autoFocus>
        {touch ? 'Ketuk untuk mulai' : 'Tekan tombol apa saja'}
      </button>
      <Maker />
    </section>
  )
}
