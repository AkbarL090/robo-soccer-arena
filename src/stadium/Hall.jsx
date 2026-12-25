import { useMemo } from 'react'
import { BoxGeometry } from 'three'
import { STADIUM } from '../config/stadium'
import { StaticBatch } from './staticBatch'
import { useArena } from './useArena'
import { useScoreboard } from './useScoreboard'

const { hallX, hallZ, roofHeight, trussHeight, trussSpacing, lampHeight, lampRowZ, standsTop } = STADIUM
const STRIP_HEIGHT = standsTop + 3.4

function createTrusses() {
  const bars = []
  const count = Math.floor(hallX / trussSpacing)
  const bottom = trussHeight
  const top = roofHeight - 0.5
  const rise = top - bottom
  const bays = 16
  const bayLength = (hallZ * 2) / bays

  for (let i = -count; i <= count; i++) {
    const x = i * trussSpacing
    bars.push({ position: [x, bottom, 0], scale: [0.16, 0.16, hallZ * 2] })
    bars.push({ position: [x, top, 0], scale: [0.16, 0.16, hallZ * 2] })
    for (let bay = 0; bay < bays; bay++) {
      const angle = Math.atan2(rise, bayLength) * (bay % 2 ? 1 : -1)
      bars.push({
        position: [x, (top + bottom) / 2, -hallZ + (bay + 0.5) * bayLength],
        rotation: [angle, 0, 0],
        scale: [0.09, 0.09, Math.hypot(rise, bayLength)],
      })
    }
  }
  // Balok memanjang tempat lampu dipasang.
  for (const side of [-1, 1]) {
    bars.push({ position: [0, bottom - 0.1, side * lampRowZ], scale: [hallX * 2, 0.14, 0.14] })
  }
  return bars
}

function createLamps() {
  const lamps = []
  for (const side of [-1, 1]) {
    for (let i = -4; i <= 4; i++) {
      lamps.push({ position: [i * 3.4, lampHeight, side * lampRowZ], rotation: [side * 0.3, 0, 0] })
    }
  }
  return lamps
}

function createWallFins() {
  const fins = []
  const height = roofHeight - standsTop
  const y = standsTop + height / 2
  for (const side of [-1, 1]) {
    for (let x = -hallX + 2; x < hallX; x += 3) {
      fins.push({ position: [x, y, side * (hallZ - 0.12)], scale: [0.22, height, 0.24] })
    }
    for (let z = -hallZ + 2; z < hallZ; z += 3) {
      // Ruang kosong untuk papan skor.
      if (Math.abs(z) < 6) continue
      fins.push({ position: [side * (hallX - 0.12), y, z], scale: [0.24, height, 0.22] })
    }
  }
  return fins
}

/** Garis cahaya di dinding, dengan warna tim di setiap setengah arena. */
function createLightStrips([left, right]) {
  return [
    [-1, left],
    [1, right],
  ].flatMap(([side, color]) => [
    { position: [side * (hallX - 0.3), STRIP_HEIGHT, 0], scale: [0.08, 0.14, hallZ * 2 - 0.6], color },
    { position: [side * (hallX / 2), STRIP_HEIGHT, -hallZ + 0.3], scale: [hallX - 0.6, 0.14, 0.08], color },
    { position: [side * (hallX / 2), STRIP_HEIGHT, hallZ - 0.3], scale: [hallX - 0.6, 0.14, 0.08], color },
  ])
}

/** Bagian dalam gedung: normal dibalik supaya menghadap ke arena. */
function createShell() {
  const shell = new BoxGeometry(hallX * 2, roofHeight, hallZ * 2, 16, 5, 13).scale(-1, -1, -1)
  shell.attributes.normal.array.forEach((value, index, array) => {
    array[index] = -value
  })
  return shell
}

function createHallGeometry(light, colors, strips) {
  const batch = new StaticBatch(light)
  const shell = createShell()
  batch.add(shell, { position: [0, roofHeight / 2 - 0.05, 0], color: colors.wall })
  shell.dispose()
  createWallFins().forEach((fin) => batch.box({ ...fin, color: colors.fin }))
  createTrusses().forEach((bar) => batch.box({ ...bar, color: colors.truss }))
  createLightStrips(strips).forEach((strip) => batch.box({ ...strip, unlit: true }))
  const lampSize = [2.2, 0.12, 0.8]
  createLamps().forEach((lamp) => batch.box({ ...lamp, scale: lampSize, color: [2.2, 2.3, 2.5], unlit: true }))
  for (const side of [-1, 1]) {
    batch.box({ position: [side * (hallX - 0.4), standsTop + 5.4, 0], scale: [0.36, 3.7, 9.4], color: '#14171b' })
  }
  return batch.build()
}

/** Dinding, atap, rangka, lampu, dan papan skor. */
export default function Hall() {
  const { arena, light } = useArena()
  const geometry = useMemo(() => createHallGeometry(light, arena.colors, arena.strips), [arena, light])
  const scoreboard = useScoreboard()

  return (
    <group>
      <mesh geometry={geometry} matrixAutoUpdate={false}>
        <meshBasicMaterial vertexColors />
      </mesh>
      {[-1, 1].map((side) => (
        <mesh key={side} position={[side * (hallX - 0.6), standsTop + 5.4, 0]} rotation-y={-side * (Math.PI / 2)}>
          <planeGeometry args={[9, 3.375]} />
          <meshBasicMaterial map={scoreboard} toneMapped={false} />
        </mesh>
      ))}
    </group>
  )
}
