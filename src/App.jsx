import { Suspense, lazy, useMemo, useRef, useState } from 'react'
import { detectGraphics, isTouchDevice, resolveQuality } from './config/quality'
import { useKeyboard } from './input/useKeyboard'
import { useMouseLook } from './input/useMouseLook'
import { useGameState } from './match/useGameState'
import Hud from './ui/Hud'
import MainMenu from './ui/MainMenu'
import PauseMenu from './ui/PauseMenu'
import ResultScreen from './ui/ResultScreen'
import RotateNotice from './ui/RotateNotice'
import TouchControls from './ui/TouchControls'
import './App.css'

const GameCanvas = lazy(() => import('./scene/GameCanvas'))

// Buka dengan ?debug untuk melihat collider dan FPS.
const isDebug = new URLSearchParams(window.location.search).has('debug')

function Game({ graphics }) {
  const surface = useRef(null)
  const [touch] = useState(isTouchDevice)
  const phase = useGameState((state) => state.phase)
  const paused = useGameState((state) => state.paused)
  const replaying = useGameState((state) => state.replaying)
  const qualityChoice = useGameState((state) => state.qualityChoice)
  const quality = useMemo(() => resolveQuality(qualityChoice, graphics), [qualityChoice, graphics])
  useKeyboard()
  useMouseLook(surface)

  const inMatch = phase !== 'menu' && phase !== 'finished'
  return (
    <main className="game">
      <div ref={surface} className="game-surface">
        <Suspense fallback={null}>
          {/* Antialias hanya bisa diatur saat canvas dibuat, jadi canvas dibuat ulang per tingkat kualitas. */}
          <GameCanvas key={quality.level} quality={quality} debug={isDebug} />
        </Suspense>
      </div>
      {phase === 'menu' && <MainMenu graphics={graphics} touch={touch} />}
      {/* HUD di atas kontrol sentuh, supaya tombol jeda tidak tertutup area geser kamera. */}
      {inMatch && touch && !paused && !replaying && <TouchControls />}
      {phase !== 'menu' && <Hud touch={touch} />}
      {inMatch && paused && <PauseMenu touch={touch} />}
      {phase === 'finished' && <ResultScreen />}
      {touch && <RotateNotice />}
    </main>
  )
}

function Unsupported() {
  return (
    <main className="unsupported">
      <h1>Browser ini belum bisa menjalankan game</h1>
      <p>ROBO SOCCER ARENA 3D membutuhkan WebGL 2. Perbarui browser, atau buka dengan Chrome, Edge, Firefox, atau Safari versi terbaru.</p>
    </main>
  )
}

export default function App() {
  const [graphics] = useState(detectGraphics)
  return graphics.supported ? <Game graphics={graphics} /> : <Unsupported />
}
