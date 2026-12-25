import { useSyncExternalStore } from 'react'
import { game } from './game'

export function useGameState(selector) {
  return useSyncExternalStore(game.store.subscribe, () => selector(game.store.get()))
}
