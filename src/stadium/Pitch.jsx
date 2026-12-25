import { useMemo } from 'react'
import { CircleGeometry, Color, Float32BufferAttribute, PlaneGeometry, RingGeometry, Vector3 } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { FIELD, GOAL } from '../config/field'
import { STADIUM } from '../config/stadium'
import { StaticBatch, irradianceAt } from './staticBatch'
import { createPitchTexture } from './textures'
import { useArena } from './useArena'

const LINE_HEIGHT = 0.006

/** Semua marka digabung menjadi satu geometri. Garis termasuk di dalam batas lapangan. */
function createMarkings() {
  const { halfLength: X, halfWidth: Z, lineWidth: w, keeperArea, centerCircleRadius: r } = FIELD
  const parts = []
  const line = (x, z, sizeX, sizeZ) => {
    const plane = new PlaneGeometry(sizeX, sizeZ)
    // Bidang belum diputar, jadi sumbu Y lokal akan menjadi -Z.
    plane.translate(x, -z, 0)
    parts.push(plane)
  }

  for (const side of [-1, 1]) {
    line(0, side * (Z - w / 2), X * 2, w)
    line(side * (X - w / 2), 0, w, Z * 2)

    const areaHalf = keeperArea.width / 2
    line(side * (X - keeperArea.depth + w / 2), 0, w, keeperArea.width)
    for (const edge of [-1, 1]) {
      line(side * (X - keeperArea.depth / 2), edge * (areaHalf - w / 2), keeperArea.depth, w)
    }
  }
  line(0, 0, w, Z * 2)
  parts.push(new RingGeometry(r - w, r, 72), new CircleGeometry(0.14, 24))

  const merged = mergeGeometries(parts)
  parts.forEach((part) => part.dispose())
  merged.rotateX(-Math.PI / 2)
  return merged
}

/** Rumput dengan variasi terang dari lampu dan bercak halus pada warna vertex. */
function createGrassGeometry(bakeLight) {
  const geometry = new PlaneGeometry(FIELD.length, FIELD.width, 60, 40).rotateX(-Math.PI / 2)
  const { position } = geometry.attributes
  const up = new Vector3(0, 1, 0)
  const point = new Vector3()
  const light = new Color()
  const colors = []
  const brightest = irradianceAt(new Vector3(0, 0, 0), up, bakeLight).g
  for (let i = 0; i < position.count; i++) {
    point.fromBufferAttribute(position, i)
    const level = Math.min(1.05, irradianceAt(point, up, bakeLight, light).g / brightest)
    const patch = Math.sin(point.x * 0.9 + point.z * 0.7) * Math.sin(point.z * 1.1 - point.x * 0.4) * 0.05
    colors.push(level * (1 + patch), level, level * (1 - patch))
  }
  geometry.setAttribute('color', new Float32BufferAttribute(colors, 3))
  return geometry
}

/** Lantai di sekeliling lapangan, digabung agar satu draw call. */
function createFloor(bakeLight, color) {
  const { hallX, hallZ } = STADIUM
  const plane = new PlaneGeometry(1, 1, 24, 20).rotateX(-Math.PI / 2)
  const batch = new StaticBatch(bakeLight)
  batch.add(plane, { position: [0, -0.02, 0], scale: [hallX * 2, 1, hallZ * 2], color })
  plane.dispose()
  return batch.build()
}

export default function Pitch({ anisotropy }) {
  const { arena, light } = useArena()
  const { pitch, colors } = arena
  const grass = useMemo(() => createPitchTexture(pitch, anisotropy), [pitch, anisotropy])
  const grassGeometry = useMemo(() => createGrassGeometry(light), [light])
  const floor = useMemo(() => createFloor(light, colors.floor), [light, colors])
  const markings = useMemo(() => createMarkings(), [])

  return (
    <group>
      <mesh geometry={floor}>
        <meshBasicMaterial vertexColors />
      </mesh>
      <mesh geometry={grassGeometry} receiveShadow>
        <meshLambertMaterial map={grass} vertexColors />
      </mesh>

      {/* Lantai di dalam gawang */}
      {[-1, 1].map((side) => (
        <mesh
          key={side}
          rotation-x={-Math.PI / 2}
          position={[side * (FIELD.halfLength + GOAL.depth / 2), 0, 0]}
          receiveShadow
        >
          <planeGeometry args={[GOAL.depth, GOAL.width + GOAL.postRadius * 2]} />
          <meshLambertMaterial color={pitch.goal} />
        </mesh>
      ))}

      <mesh geometry={markings} position-y={LINE_HEIGHT} receiveShadow>
        <meshLambertMaterial
          color={pitch.line}
          emissive={pitch.line}
          emissiveIntensity={pitch.lineGlow ?? 0}
          polygonOffset
          polygonOffsetFactor={-2}
          polygonOffsetUnits={-2}
        />
      </mesh>
    </group>
  )
}
