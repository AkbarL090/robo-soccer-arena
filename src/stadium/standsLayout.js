import { STADIUM } from '../config/stadium'
import { TEAMS } from '../config/teams'

const { stands, standsTop, concourseDepth } = STADIUM
const ACCENT_ROWS = [4, 5]

/** Satu cincin persegi mengelilingi arena, terdiri dari empat balok. */
function ring(innerX, innerZ, depth, height) {
  const y = height / 2
  return [-1, 1].flatMap((side) => [
    { position: [0, y, side * (innerZ + depth / 2)], scale: [(innerX + depth) * 2, height, depth] },
    { position: [side * (innerX + depth / 2), y, 0], scale: [depth, height, innerZ * 2] },
  ])
}

function seatColor(x, row) {
  const team = x < 0 ? TEAMS.A : TEAMS.B
  const isAccentRow = ACCENT_ROWS.includes(row)
  if (team === TEAMS.A) return isAccentRow ? team.primary : team.accent
  return isAccentRow ? team.accent : '#21427f'
}

/** Posisi undakan, tangga, dan kursi. Dipakai oleh tribun dan penonton. */
export function createStandsLayout() {
  const { innerX, innerZ, rows, rowDepth, rowRise, frontHeight, seatSpacing, aisleEvery, aisleWidth } = stands
  const tiers = []
  const seats = []
  const steps = []

  for (let row = 0; row < rows; row++) {
    const x0 = innerX + row * rowDepth
    const z0 = innerZ + row * rowDepth
    const height = frontHeight + row * rowRise
    tiers.push(...ring(x0, z0, rowDepth, height))

    // along: posisi menyusur baris. out: jarak dari tengah lapangan.
    const place = (half, out, toWorld, rotationFor) => {
      const count = Math.floor((half * 2 - 1) / seatSpacing)
      for (const side of [-1, 1]) {
        for (let i = 0; i < count; i++) {
          const along = (i - (count - 1) / 2) * seatSpacing
          const toAisle = Math.abs(along - Math.round(along / aisleEvery) * aisleEvery)
          if (toAisle < aisleWidth / 2 + 0.1) continue
          const [x, z] = toWorld(along, side * (out + rowDepth * 0.55))
          seats.push({ position: [x, height, z], rotation: [0, rotationFor(side), 0], color: seatColor(x, row) })
        }
        if (row === 0) continue
        const reach = Math.floor((half - 1) / aisleEvery)
        for (let i = -reach; i <= reach; i++) {
          const [x, z] = toWorld(i * aisleEvery, side * (out - rowDepth * 0.2))
          steps.push({
            position: [x, height - rowRise * 0.75, z],
            rotation: [0, rotationFor(side), 0],
            scale: [aisleWidth, rowRise / 2, rowDepth * 0.4],
          })
        }
      }
    }
    place(x0, z0, (along, out) => [along, out], (side) => (side > 0 ? 0 : Math.PI))
    place(z0, x0, (along, out) => [out, along], (side) => (side * Math.PI) / 2)
  }

  tiers.push(...ring(innerX + rows * rowDepth, innerZ + rows * rowDepth, concourseDepth, standsTop))
  return { tiers, seats, steps }
}
