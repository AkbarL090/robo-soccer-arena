import { useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import { game } from '../match/game'
import { ShieldRig } from './shieldRig'

export default function Shields() {
  const rig = useMemo(() => new ShieldRig(), [])
  useFrame(() => {
    if (game.stage) rig.update(game.stage, game.effects.time, game.isFirstPerson)
  })
  return <primitive object={rig.mesh} />
}
