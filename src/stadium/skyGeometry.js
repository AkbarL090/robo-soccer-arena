import { Color, Float32BufferAttribute, SphereGeometry } from 'three'

const RADIUS = 130

/** Kubah langit bergradasi. Warnanya di vertex, jadi tidak perlu gambar langit. */
export function createSkyGeometry({ top, middle, horizon }) {
  const geometry = new SphereGeometry(RADIUS, 24, 32)
  const { position } = geometry.attributes
  const stops = [horizon, middle, top].map((color) => new Color(color))
  const tint = new Color()
  const colors = []
  for (let i = 0; i < position.count; i++) {
    const height = Math.max(0, position.getY(i) / RADIUS)
    if (height < 0.3) tint.copy(stops[0]).lerp(stops[1], height / 0.3)
    else tint.copy(stops[1]).lerp(stops[2], Math.min(1, (height - 0.3) / 0.5))
    colors.push(tint.r, tint.g, tint.b)
  }
  geometry.setAttribute('color', new Float32BufferAttribute(colors, 3))
  return geometry
}
