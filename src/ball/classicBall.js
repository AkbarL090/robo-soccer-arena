import { Float32BufferAttribute, IcosahedronGeometry, MeshLambertMaterial, Vector3 } from 'three'
import { BALL } from '../config/ball'

/** Bola dengan dua belas pelat gelap di titik sudut ikosahedron. */
function createBallGeometry() {
  const corners = new IcosahedronGeometry(1, 0).attributes.position
  const centers = Array.from({ length: corners.count }, (_, i) => new Vector3().fromBufferAttribute(corners, i).normalize())
  const geometry = new IcosahedronGeometry(BALL.radius, 6)
  const { position } = geometry.attributes
  const colors = []
  const face = new Vector3()
  const vertex = new Vector3()
  for (let i = 0; i < position.count; i += 3) {
    face.set(0, 0, 0)
    for (let k = 0; k < 3; k++) face.add(vertex.fromBufferAttribute(position, i + k))
    face.normalize()
    const isPlate = centers.some((center) => center.dot(face) > 0.94)
    const color = isPlate ? [0.03, 0.035, 0.045] : [0.95, 0.95, 0.93]
    colors.push(...color, ...color, ...color)
  }
  geometry.setAttribute('color', new Float32BufferAttribute(colors, 3))
  // Permukaan halus: normal mengikuti arah dari pusat bola.
  const normals = Array.from(position.array, (value) => value / BALL.radius)
  geometry.setAttribute('normal', new Float32BufferAttribute(normals, 3))
  return geometry
}

export function createClassicBall() {
  const geometry = createBallGeometry()
  const material = new MeshLambertMaterial({ vertexColors: true })
  return {
    geometry,
    material,
    dispose() {
      geometry.dispose()
      material.dispose()
    },
  }
}
