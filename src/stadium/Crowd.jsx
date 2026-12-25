import { useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import { game } from '../match/game'
import { createCrowd } from './crowdModel'
import { useArena } from './useArena'

/** Penonton yang bergoyang, lalu berdiri dan melompat saat timnya menekan atau mencetak gol. */
export default function Crowd({ density }) {
  const { light } = useArena()
  const crowd = useMemo(() => createCrowd(density, light), [density, light])

  useFrame(() => crowd.update(game.effects))
  return crowd.meshes.map((mesh) => <primitive key={mesh.uuid} object={mesh} />)
}
