import { useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import { game } from '../match/game'
import { WeaponShowcaseRig } from './weaponShowcaseRig'

export default function WeaponShowcase() {
  const rig = useMemo(() => new WeaponShowcaseRig(), [])
  useFrame(({ clock }) => rig.update(game, clock.elapsedTime))
  return <primitive object={rig.mesh} />
}
