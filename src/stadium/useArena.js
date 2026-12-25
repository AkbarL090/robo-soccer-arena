import { useMemo } from 'react'
import { ARENAS } from '../config/arenas'
import { useGameState } from '../match/useGameState'
import { createBakeLight } from './staticBatch'

/** Tema lapangan yang sedang dipilih, beserta cahaya untuk memanggang geometri. */
export function useArena() {
  const id = useGameState((state) => state.arena)
  const arena = ARENAS[id]
  const light = useMemo(() => createBakeLight(ARENAS[id]), [id])
  return { id, arena, light }
}
