import { useEffect } from 'react'
import { useFrame } from '@react-three/fiber'
import { Stats } from '@react-three/drei'
import { Physics, useRapier } from '@react-three/rapier'
import Ball from '../ball/Ball'
import { game } from '../match/game'
import PlayerMarker from '../robot/PlayerMarker'
import Robots from '../robot/Robots'
import Stadium from '../stadium/Stadium'
import { useArena } from '../stadium/useArena'
import Effects from '../vfx/Effects'
import GachaStage from '../vfx/GachaStage'
import WeaponShowcase from '../vfx/WeaponShowcase'
import AdaptiveQuality from './AdaptiveQuality'
import BlobShadows from './BlobShadows'
import CameraRig from './CameraRig'
import Lighting from './Lighting'

/** Menjalankan simulasi lebih dulu daripada semua komponen tampilan. */
function Simulation() {
  const { rapier, world } = useRapier()
  useEffect(() => game.attach(rapier, world), [rapier, world])
  useFrame((state, delta) => game.frame(delta), -2)
  return null
}

export default function GameScene({ quality, debug }) {
  const { arena } = useArena()
  const hasShadows = quality.shadowMapSize > 0
  return (
    <>
      <color attach="background" args={[arena.background]} />
      <Lighting quality={quality} />
      {/* Langkah fisika dijalankan oleh game.frame(), jadi Physics sendiri dijeda. */}
      <Physics paused debug={debug}>
        <Stadium quality={quality} />
        <Simulation />
      </Physics>
      <Robots quality={quality} />
      <Ball castShadow={hasShadows} />
      <PlayerMarker />
      <GachaStage quality={quality} />
      <WeaponShowcase />
      <Effects amount={quality.effects} />
      {!hasShadows && <BlobShadows />}
      <CameraRig />
      <AdaptiveQuality maxDpr={quality.maxDpr} enabled={quality.adaptive} />
      {debug && <Stats />}
    </>
  )
}
