import { useEffect } from 'react'
import { game } from '../../match/game'

/** Memberi tahu kamera tepi kiri panel, supaya subjeknya tidak tertutup. */
export function usePanelEdge(panel) {
  useEffect(() => {
    const measure = () => {
      game.panelLeft = panel.current.getBoundingClientRect().left / window.innerWidth
    }
    measure()
    window.addEventListener('resize', measure)
    return () => window.removeEventListener('resize', measure)
  }, [panel])
}
