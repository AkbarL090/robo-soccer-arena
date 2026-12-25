import { useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import { game } from '../match/game'
import { BatteryBarRig } from './batteryBarRig'

export default function BatteryBars() {
  const rig = useMemo(() => new BatteryBarRig(), [])
  useFrame(() => {
    if (game.stage) rig.update(game.stage, Boolean(game.replay))
  })
  return <primitive object={rig.mesh} />
}
