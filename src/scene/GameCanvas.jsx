import { Suspense } from 'react'
import { Canvas } from '@react-three/fiber'
import { CAMERA, MENU_CAMERA } from '../config/camera'
import GameScene from './GameScene'

const INITIAL_CAMERA = { position: MENU_CAMERA.shots.beranda.position, fov: MENU_CAMERA.minFov, near: CAMERA.near, far: CAMERA.far }

/** Dimuat terpisah dari menu, karena berisi Three.js dan Rapier. */
export default function GameCanvas({ quality, debug }) {
  return (
    <Canvas
      className="game-canvas"
      shadows={quality.shadowMapSize > 0 ? 'percentage' : false}
      dpr={Math.min(window.devicePixelRatio, quality.maxDpr)}
      gl={{ antialias: quality.antialias, powerPreference: 'high-performance', stencil: false }}
      camera={INITIAL_CAMERA}
    >
      <Suspense fallback={null}>
        <GameScene quality={quality} debug={debug} />
      </Suspense>
    </Canvas>
  )
}
