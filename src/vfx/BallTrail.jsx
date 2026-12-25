import { useEffect, useMemo } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { BALLS } from '../config/cosmetics'
import { game } from '../match/game'
import { useGameState } from '../match/useGameState'
import { TrailRibbon } from './trailRibbon'

export default function BallTrail() {
  const ribbon = useMemo(() => new TrailRibbon(), [])
  const camera = useThree((state) => state.camera)
  const ballSkin = useGameState((state) => state.ballSkin)
  useEffect(() => ribbon.setTint(BALLS[ballSkin].trail), [ribbon, ballSkin])

  useFrame(() => {
    const { stage, effects } = game
    if (!stage) return
    // Kecepatan bola tidak direkam, jadi jejak hanya tampil di permainan langsung.
    const trail = stage.isReplay ? { ...effects.trail, heat: 0 } : effects.trail
    ribbon.update(stage.ball, camera, trail, game.viewDelta > 0)
  })
  return <primitive object={ribbon.mesh} />
}
