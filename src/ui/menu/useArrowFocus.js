import { useEffect } from 'react'

const ARROWS = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }
const center = (element) => {
  const { left, top, width, height } = element.getBoundingClientRect()
  return { x: left + width / 2, y: top + height / 2 }
}

/** Tombol panah berpindah ke tombol terdekat pada arah itu, seperti menu konsol. */
export function useArrowFocus(root, onBack) {
  useEffect(() => {
    const element = root.current
    const handle = (event) => {
      if (event.key === 'Escape' && onBack) {
        onBack()
        return
      }
      const arrow = ARROWS[event.key]
      if (!arrow || event.target.tagName === 'INPUT') return
      const items = [...element.querySelectorAll('button:not(:disabled), input')].filter((item) => item.offsetParent)
      if (!items.length) return
      event.preventDefault()
      const current = items.includes(document.activeElement) ? document.activeElement : null
      if (!current) {
        items[0].focus()
        return
      }
      const from = center(current)
      let best = null
      let bestScore = Infinity
      for (const item of items) {
        if (item === current) continue
        const to = center(item)
        const along = (to.x - from.x) * arrow[0] + (to.y - from.y) * arrow[1]
        const across = Math.abs((to.x - from.x) * arrow[1]) + Math.abs((to.y - from.y) * arrow[0])
        if (along < 4) continue
        const score = along + across * 2.2
        if (score < bestScore) {
          best = item
          bestScore = score
        }
      }
      best?.focus()
    }
    window.addEventListener('keydown', handle)
    return () => window.removeEventListener('keydown', handle)
  }, [root, onBack])
}
