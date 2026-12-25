import { useMemo } from 'react'
import { createBackdrop } from './backdrops'
import { useArena } from './useArena'

export default function Backdrop() {
  const { arena, light } = useArena()
  const geometry = useMemo(() => createBackdrop(arena.backdrop, light), [arena, light])
  return (
    <mesh geometry={geometry} matrixAutoUpdate={false}>
      <meshBasicMaterial vertexColors />
    </mesh>
  )
}
