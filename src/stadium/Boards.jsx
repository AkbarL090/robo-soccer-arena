import { useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import { BOARD, FIELD, GOAL } from '../config/field'
import { MAKER } from '../config/maker'
import { TEAMS } from '../config/teams'
import { game } from '../match/game'
import { useGameState } from '../match/useGameState'
import { createBoardTexture, createGoalBoardTexture } from './textures'
import InstancedParts from './InstancedParts'
import { StaticBatch } from './staticBatch'
import { useArena } from './useArena'

const { halfLength: X, halfWidth: Z } = FIELD
const { height: H, thickness: T } = BOARD
const GOAL_EDGE = GOAL.width / 2 + GOAL.postRadius * 2
const END_LENGTH = Z - GOAL_EDGE

// Setiap panel menghadap ke lapangan. Permukaannya tepat di garis batas.
function createPanels(side) {
  const panels = []
  const ends = []
  const count = 2
  const sideLength = X / count
  for (let i = 0; i < count; i++) {
    const x = side * (sideLength * (i + 0.5))
    panels.push({ position: [x, H / 2, -Z], rotation: [0, 0, 0], length: sideLength })
    panels.push({ position: [x, H / 2, Z], rotation: [0, Math.PI, 0], length: sideLength })
  }
  for (const edge of [-1, 1]) {
    ends.push({
      position: [side * X, H / 2, edge * (GOAL_EDGE + END_LENGTH / 2)],
      rotation: [0, -side * (Math.PI / 2), 0],
      length: END_LENGTH,
    })
  }
  const resize = ({ length, ...panel }) => ({ ...panel, scale: [length, H, 1] })
  return { panels: panels.map(resize), ends: ends.map(resize) }
}

function createStructure(light, color) {
  const batch = new StaticBatch(light)
  const add = (x, z, sizeX, sizeZ) => {
    batch.box({ position: [x, H / 2 - 0.01, z], scale: [sizeX, H - 0.02, sizeZ], color })
    batch.box({ position: [x, H + 0.02, z], scale: [sizeX + 0.03, 0.05, sizeZ + 0.03], color: '#8d959d' })
  }
  // Inti papan mundur sedikit supaya tidak bertumpuk dengan panel grafis.
  const offset = T / 2 + 0.01
  for (const side of [-1, 1]) {
    add(0, side * (Z + offset), (X + T) * 2, T)
    for (const edge of [-1, 1]) {
      add(side * (X + offset), edge * (GOAL_EDGE + END_LENGTH / 2), T, END_LENGTH)
    }
  }
  return batch.build()
}

function TeamPanels({ side, team, anisotropy, celebration }) {
  const { panels, ends } = useMemo(() => createPanels(side), [side])
  const texture = useMemo(() => createBoardTexture(team, anisotropy), [team, anisotropy])
  // Papan di belakang gawang memuat nama pembuat game.
  const makerTexture = useMemo(() => createBoardTexture(team, anisotropy, `made by ${MAKER.name}`), [team, anisotropy])
  return [[panels, texture], [ends, makerTexture]].map(([items, map], index) => (
    <InstancedParts key={index} items={items}>
      <planeGeometry args={[1, 1]} />
      <meshBasicMaterial map={celebration ?? map} color="#dfe3e8" />
    </InstancedParts>
  ))
}

export default function Boards({ anisotropy }) {
  const { arena, light } = useArena()
  const structure = useMemo(() => createStructure(light, arena.colors.boards), [arena, light])
  const goalTextures = useMemo(
    () => ({ A: createGoalBoardTexture(TEAMS.A, anisotropy), B: createGoalBoardTexture(TEAMS.B, anisotropy) }),
    [anisotropy],
  )
  const scorer = useGameState((state) => (state.phase === 'goal' ? state.lastScorer : null))
  const celebration = scorer && goalTextures[scorer]

  useFrame(() => {
    if (celebration) celebration.offset.set((game.effects.time * 0.35) % 1, 0)
  })

  return (
    <group>
      <mesh geometry={structure} matrixAutoUpdate={false}>
        <meshBasicMaterial vertexColors />
      </mesh>
      <TeamPanels side={-1} team={TEAMS.A} anisotropy={anisotropy} celebration={celebration} />
      <TeamPanels side={1} team={TEAMS.B} anisotropy={anisotropy} celebration={celebration} />
    </group>
  )
}
