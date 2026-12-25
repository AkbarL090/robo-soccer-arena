import { useEffect, useRef } from 'react'
import { Environment, Lightformer } from '@react-three/drei'
import { useArena } from '../stadium/useArena'

/**
 * Satu lampu untuk benda bergerak dan bayangannya.
 * Cahaya stadion sudah dipanggang di staticBatch.js.
 */
export default function Lighting({ quality }) {
  const light = useRef(null)
  const { shadowMapSize, reflections } = quality
  const { id, arena } = useArena()
  const { sun, hemisphere, pitch, background } = arena

  useEffect(() => {
    // Peta bayangan harus dibuat ulang jika ukurannya berubah.
    light.current.shadow.map?.dispose()
    light.current.shadow.map = null
  }, [shadowMapSize])

  return (
    <>
      <hemisphereLight key={id} args={hemisphere} />
      <directionalLight
        ref={light}
        position={sun.position}
        color={sun.color}
        intensity={sun.intensity}
        castShadow={shadowMapSize > 0}
        shadow-mapSize={[shadowMapSize || 1, shadowMapSize || 1]}
        shadow-camera-left={-17}
        shadow-camera-right={17}
        shadow-camera-top={12}
        shadow-camera-bottom={-12}
        shadow-camera-near={2}
        shadow-camera-far={42}
        shadow-bias={-0.0005}
        shadow-normalBias={0.03}
      />
      {/* Pantulan untuk badan robot, dirender sekali tanpa file HDRI. */}
      {reflections && (
        <Environment key={`env-${id}`} resolution={64} frames={1} environmentIntensity={0.55}>
          <color attach="background" args={[background]} />
          <Lightformer form="rect" intensity={6} color={sun.color} position={[0, 8, 5]} rotation-x={Math.PI / 2} scale={[24, 1.6, 1]} />
          <Lightformer form="rect" intensity={6} color={sun.color} position={[0, 8, -5]} rotation-x={Math.PI / 2} scale={[24, 1.6, 1]} />
          <Lightformer form="rect" intensity={0.5} color={pitch.base[1]} position={[0, -5, 0]} rotation-x={-Math.PI / 2} scale={[30, 20, 1]} />
        </Environment>
      )}
    </>
  )
}
