import { useEffect, useMemo } from 'react'
import { useGameState } from '../match/useGameState'
import { createScoreboard } from './textures'

/** Tekstur papan skor yang mengikuti skor dan waktu pertandingan. */
export function useScoreboard() {
  const board = useMemo(() => createScoreboard(), [])
  const score = useGameState((state) => state.score)
  const seconds = useGameState((state) => state.seconds)
  useEffect(() => board.draw(score, seconds), [board, score, seconds])
  return board.texture
}
