import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { BeamRig } from './beamRig'
import { game } from '../match/game'

/** Lampu sorot bergerak saat gol dan saat tim menang. */
export default function GoalBeams() {
  const group = useRef(null)
  const rig = useMemo(() => new BeamRig(), [])

  useFrame(() => {
    group.current.visible = game.effects.celebration.time > 0
    if (group.current.visible) rig.update(game.effects)
  })

  return (
    <group ref={group} visible={false}>
      {rig.beams.map((beam) => (
        <primitive key={beam.uuid} object={beam} />
      ))}
    </group>
  )
}
