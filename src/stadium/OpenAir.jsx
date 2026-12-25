import { useMemo } from 'react'
import { BackSide } from 'three'
import { STADIUM } from '../config/stadium'
import { createSkyGeometry } from './skyGeometry'
import { StaticBatch } from './staticBatch'
import { useArena } from './useArena'
import { useScoreboard } from './useScoreboard'

const { hallX, hallZ, standsTop, lampHeight } = STADIUM
const MAST_X = hallX - 5
const MAST_Z = hallZ - 1
const BOARD_Y = standsTop + 4.6
const BOARD_X = hallX - 1.4

/** Menara lampu di empat sudut dan tiang papan skor di belakang tribun. */
function createMasts(light) {
  const batch = new StaticBatch(light)
  for (const x of [-MAST_X, MAST_X]) {
    for (const z of [-MAST_Z, MAST_Z]) {
      const height = lampHeight + 3
      batch.box({ position: [x, height / 2, z], scale: [0.45, height, 0.45], color: '#6d7680' })
      batch.box({ position: [x, height, z], scale: [5, 0.25, 0.3], color: '#6d7680' })
      for (let i = -2; i <= 2; i++) {
        for (const row of [0.55, 1.45]) {
          const at = [x + i * 0.95, height + row, z - Math.sign(z) * 0.2]
          batch.box({ position: at, rotation: [Math.sign(z) * 0.35, 0, 0], scale: [0.8, 0.75, 0.14], color: [2.3, 2.25, 2.1], unlit: true })
        }
      }
    }
  }
  for (const side of [-1, 1]) {
    batch.box({ position: [side * (BOARD_X + 0.25), BOARD_Y, 0], scale: [0.36, 3.7, 9.4], color: '#1b1f24' })
    for (const z of [-3.6, 3.6]) {
      batch.box({ position: [side * (BOARD_X + 0.6), BOARD_Y / 2, z], scale: [0.35, BOARD_Y, 0.35], color: '#5c646d' })
    }
  }
  return batch.build()
}

/** Arena terbuka: langit, menara lampu, dan papan skor. */
export default function OpenAir() {
  const { arena, light } = useArena()
  const sky = useMemo(() => createSkyGeometry(arena.dome), [arena])
  const masts = useMemo(() => createMasts(light), [light])
  const scoreboard = useScoreboard()

  return (
    <group>
      <mesh geometry={sky} renderOrder={-1}>
        <meshBasicMaterial vertexColors side={BackSide} depthWrite={false} toneMapped={false} />
      </mesh>
      <mesh geometry={masts} matrixAutoUpdate={false}>
        <meshBasicMaterial vertexColors />
      </mesh>
      {[-1, 1].map((side) => (
        <mesh key={side} position={[side * BOARD_X, BOARD_Y, 0]} rotation-y={-side * (Math.PI / 2)}>
          <planeGeometry args={[9, 3.375]} />
          <meshBasicMaterial map={scoreboard} toneMapped={false} />
        </mesh>
      ))}
    </group>
  )
}
