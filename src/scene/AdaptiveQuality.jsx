import { useEffect, useMemo } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { FrameGovernor } from './frameGovernor'

/** Menurunkan resolusi render jika perangkat tidak sanggup, tanpa mengubah tampilan UI. */
export default function AdaptiveQuality({ maxDpr, enabled }) {
  const setDpr = useThree((state) => state.setDpr)
  const base = Math.min(window.devicePixelRatio, maxDpr)
  const governor = useMemo(() => new FrameGovernor(base), [base])

  useEffect(() => setDpr(base), [setDpr, base])

  useFrame((state, delta) => {
    if (!enabled) return
    const next = governor.sample(delta)
    if (next) setDpr(next)
  })
  return null
}
