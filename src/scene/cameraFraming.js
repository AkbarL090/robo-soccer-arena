import { MathUtils, Vector3 } from 'three'

const UP = new Vector3(0, 1, 0)

/**
 * Menghitung FOV vertikal terkecil (derajat) agar semua titik terlihat.
 * `margin` 1.08 berarti ada ruang kosong 8% di tepi.
 */
export function fitFov({ position, target, frame, aspect, min, max, margin = 1.08 }) {
  const eye = new Vector3(...position)
  const forward = new Vector3(...target).sub(eye).normalize()
  const right = new Vector3().crossVectors(forward, UP).normalize()
  const up = new Vector3().crossVectors(right, forward)
  const ray = new Vector3()

  let tangent = 0
  for (const point of frame) {
    ray.set(...point).sub(eye)
    const depth = ray.dot(forward)
    if (depth <= 0) return max
    const horizontal = Math.abs(ray.dot(right)) / depth / aspect
    const vertical = Math.abs(ray.dot(up)) / depth
    tangent = Math.max(tangent, horizontal, vertical)
  }

  const fov = MathUtils.radToDeg(2 * Math.atan(tangent * margin))
  return MathUtils.clamp(fov, min, max)
}
