import { canFullscreen, toggleFullscreen, useFullscreen } from './fullscreen'

export default function FullscreenButton({ className }) {
  const isFull = useFullscreen()
  if (!canFullscreen) return null
  return (
    <button type="button" className={className} aria-pressed={isFull} onClick={toggleFullscreen}>
      {isFull ? 'Keluar layar penuh' : 'Layar penuh'}
    </button>
  )
}
