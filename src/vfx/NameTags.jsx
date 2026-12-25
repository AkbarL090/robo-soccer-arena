import { useEffect, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import { NameTagRig } from './nameTagRig'
import { game } from '../match/game'

/** Nama orang di atas robot yang ia kendalikan. */
export default function NameTags() {
  const rig = useMemo(() => new NameTagRig(), [])
  useEffect(() => () => rig.dispose(), [rig])
  useFrame(() => rig.update(game))
  return <primitive object={rig.group} />
}
