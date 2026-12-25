import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { game } from '../match/game'

const { pulses } = game.effects

/** Gelombang kejut di lantai saat tendangan keras, tackle, dan penyelamatan. */
export default function GroundPulses() {
  const rings = useRef([])

  useFrame(() => {
    pulses.forEach((pulse, index) => {
      const ring = rings.current[index]
      const progress = pulse.age / pulse.life
      ring.visible = progress < 1
      if (!ring.visible) return
      ring.position.set(pulse.x, 0.025, pulse.z)
      ring.scale.setScalar(pulse.size * (1 - (1 - progress) ** 3))
      ring.material.color.set(pulse.color)
      ring.material.opacity = (1 - progress) * 0.8
    })
  })

  return pulses.map((_, index) => (
    <mesh
      key={index}
      ref={(element) => {
        rings.current[index] = element
      }}
      rotation-x={-Math.PI / 2}
      visible={false}
      renderOrder={1}
    >
      <ringGeometry args={[0.86, 1, 40]} />
      <meshBasicMaterial transparent depthWrite={false} toneMapped={false} />
    </mesh>
  ))
}
