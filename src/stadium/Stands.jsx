import { useMemo } from 'react'
import { BoxGeometry } from 'three'
import { STADIUM } from '../config/stadium'
import { createStandsLayout } from './standsLayout'
import { StaticBatch } from './staticBatch'
import { useArena } from './useArena'

const { stands } = STADIUM

// Urutan sisi pada BoxGeometry: +x, -x, +y, -y, +z, -z
const HIDDEN_FACES = { base: [3, 4], back: [3] }

function openBox(width, height, depth, hidden) {
  const box = new BoxGeometry(width, height, depth)
  const index = Array.from(box.index.array).filter((_, i) => !hidden.includes(Math.floor(i / 6)))
  box.setIndex(index)
  return box
}

/** Kursi tanpa sisi yang tidak pernah terlihat, karena jumlahnya ribuan. */
function createSeatParts() {
  return [
    openBox(0.46, 0.34, 0.42, HIDDEN_FACES.base).translate(0, 0.21, 0),
    openBox(0.46, 0.5, 0.07, HIDDEN_FACES.back).rotateX(-0.14).translate(0, 0.6, 0.21),
  ]
}

/** Pagar pengaman di depan baris pertama. */
function createRailing() {
  const { innerX, innerZ, frontHeight } = stands
  const x = innerX + 0.08
  const z = innerZ + 0.08
  const bars = []
  for (const side of [-1, 1]) {
    for (const height of [0.45, 0.9]) {
      bars.push({ position: [0, frontHeight + height, side * z], scale: [x * 2, 0.045, 0.045] })
      bars.push({ position: [side * x, frontHeight + height, 0], scale: [0.045, 0.045, z * 2] })
    }
    for (let i = -9; i <= 9; i++) {
      bars.push({ position: [(i / 9) * x, frontHeight + 0.45, side * z], scale: [0.05, 0.9, 0.05] })
    }
    for (let i = -6; i <= 6; i++) {
      bars.push({ position: [side * x, frontHeight + 0.45, (i / 6) * z], scale: [0.05, 0.9, 0.05] })
    }
  }
  return bars
}

function createGeometries(light, colors) {
  const { tiers, seats, steps } = createStandsLayout()
  const structure = new StaticBatch(light)
  tiers.forEach((tier) => structure.box({ ...tier, color: colors.stands }))
  steps.forEach((step) => structure.box({ ...step, color: colors.steps }))
  createRailing().forEach((bar) => structure.box({ ...bar, color: '#aeb5bc' }))

  // Dibagi per sisi dan per tim, supaya bagian di luar layar tidak ikut digambar.
  const parts = createSeatParts()
  const blocks = new Map()
  for (const seat of seats) {
    const key = `${Math.round(seat.rotation[1] * 2)}:${seat.position[0] < 0}`
    if (!blocks.has(key)) blocks.set(key, new StaticBatch(light))
    parts.forEach((part) => blocks.get(key).add(part, seat))
  }
  parts.forEach((part) => part.dispose())
  return [structure, ...blocks.values()].map((batch) => batch.build())
}

export default function Stands() {
  const { arena, light } = useArena()
  const geometries = useMemo(() => createGeometries(light, arena.colors), [arena, light])
  return geometries.map((geometry) => (
    <mesh key={geometry.uuid} geometry={geometry} matrixAutoUpdate={false}>
      <meshBasicMaterial vertexColors />
    </mesh>
  ))
}
