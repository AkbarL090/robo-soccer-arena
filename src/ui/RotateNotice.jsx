import { useEffect } from 'react'
import { game } from '../match/game'
import { canFullscreen, enterFullscreen } from './fullscreen'

/** Terlihat hanya saat ponsel tegak, diatur lewat CSS. Pertandingan otomatis dijeda. */
export default function RotateNotice() {
  useEffect(() => {
    const portrait = window.matchMedia('(orientation: portrait)')
    const pauseInPortrait = () => {
      if (portrait.matches) game.pause()
    }
    portrait.addEventListener('change', pauseInPortrait)
    return () => portrait.removeEventListener('change', pauseInPortrait)
  }, [])

  return (
    <div className="rotate-notice" role="alert">
      <p>Putar ponsel ke posisi mendatar untuk bermain.</p>
      {canFullscreen && (
        <button type="button" className="primary" onClick={enterFullscreen}>
          Putar otomatis, layar penuh
        </button>
      )}
    </div>
  )
}
