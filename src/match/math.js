export const clamp = (value, min, max) => Math.min(max, Math.max(min, value))
export const lerp = (a, b, t) => a + (b - a) * t
export const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)

/** Sudut hadap: 0 ke +Z, positif ke arah +X. */
export const angleOf = (x, z) => Math.atan2(x, z)
export const angleTo = (from, to) => Math.atan2(to.x - from.x, to.z - from.z)

/** Selisih sudut terpendek dari a ke b, antara -PI dan PI. */
export function angleDelta(a, b) {
  const delta = (b - a) % (Math.PI * 2)
  if (delta > Math.PI) return delta - Math.PI * 2
  if (delta < -Math.PI) return delta + Math.PI * 2
  return delta
}

export function approach(value, target, step) {
  return value < target ? Math.min(target, value + step) : Math.max(target, value - step)
}

/** Jarak titik p ke ruas garis a-b. */
export function distanceToSegment(p, a, b) {
  const dx = b.x - a.x
  const dz = b.z - a.z
  const length = dx * dx + dz * dz
  const t = length ? clamp(((p.x - a.x) * dx + (p.z - a.z) * dz) / length, 0, 1) : 0
  return Math.hypot(p.x - a.x - dx * t, p.z - a.z - dz * t)
}

export function formatClock(seconds) {
  const minutes = Math.floor(seconds / 60)
  return `${String(minutes).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`
}
