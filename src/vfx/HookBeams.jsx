import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { AdditiveBlending } from 'three'
import { game } from '../match/game'

const { hooks } = game.effects

/** Garis kait magnet dari laras ke sasaran. */
export default function HookBeams() {
  const beams = useRef([])

  useFrame(() => {
    hooks.forEach(({ from, to, age }, index) => {
      const beam = beams.current[index]
      beam.visible = age < 1
      if (!beam.visible) return
      const length = Math.hypot(to.x - from.x, to.y - from.y, to.z - from.z)
      const width = 1 - age
      beam.position.set((from.x + to.x) / 2, (from.y + to.y) / 2, (from.z + to.z) / 2)
      beam.lookAt(to.x, to.y, to.z)
      beam.scale.set(width, width, length)
      beam.material.opacity = width
    })
  })

  return hooks.map((_, index) => (
    <mesh
      key={index}
      ref={(element) => {
        beams.current[index] = element
      }}
      visible={false}
      frustumCulled={false}
      renderOrder={2}
    >
      <boxGeometry args={[0.07, 0.07, 1]} />
      <meshBasicMaterial color="#c08bff" transparent blending={AdditiveBlending} depthWrite={false} toneMapped={false} />
    </mesh>
  ))
}
