import { useMemo } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { game } from '../match/game'
import { EyeWeaponRig } from './eyeWeaponRig'

export default function EyeWeapon() {
  const rig = useMemo(() => new EyeWeaponRig(), [])
  const camera = useThree((state) => state.camera)
  useFrame(() => rig.update(camera, game))
  return <primitive object={rig.group} />
}
