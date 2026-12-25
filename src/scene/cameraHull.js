import { STADIUM } from '../config/stadium'
import { clamp } from '../match/math'

const { stands, hallX, hallZ, trussHeight } = STADIUM
// Cukup tinggi untuk melewati kepala penonton yang melompat.
const HEAD_ROOM = 1.9
const GAP = 0.6

/** Tinggi tribun di suatu titik, 0 di area lapangan. */
function standHeight(x, z) {
  const out = Math.max(Math.abs(x) - stands.innerX, Math.abs(z) - stands.innerZ)
  // Mulai naik sebelum baris pertama, supaya kamera tidak melompat.
  const lead = 1.6
  if (out < -lead) return 0
  if (out < 0) return stands.frontHeight * (1 + out / lead)
  return stands.frontHeight + Math.min(out / stands.rowDepth, stands.rows) * stands.rowRise
}

/** Menahan kamera di dalam gedung dan di atas tribun. */
export function keepCameraInside(position) {
  position.x = clamp(position.x, -hallX + GAP, hallX - GAP)
  position.z = clamp(position.z, -hallZ + GAP, hallZ - GAP)
  const height = standHeight(position.x, position.z)
  const floor = height ? height + HEAD_ROOM : 0.4
  position.y = clamp(position.y, floor, trussHeight - GAP)
  return position
}
