import { BoxGeometry, BufferGeometry, Color, Euler, Float32BufferAttribute, Matrix4, Quaternion, Vector3 } from 'three'
import { STADIUM } from '../config/stadium'

const LAMPS = [
  [-11, 12],
  [11, -12],
  [11, 12],
  [-11, -12],
].map(([x, z]) => {
  const position = new Vector3(x, STADIUM.lampHeight, z)
  const aim = new Vector3(Math.sign(x) * 3, 0, -Math.sign(z)).sub(position).normalize()
  return { position, aim }
})
const CONE_OUTER = Math.cos(1)
const CONE_INNER = Math.cos(0.25)
const SEGMENT = 4

const toLamp = new Vector3()

/** Mengubah pengaturan cahaya sebuah arena menjadi nilai siap pakai. */
export function createBakeLight({ light, sun, indoor }) {
  return {
    sky: new Color(light.sky),
    ground: new Color(light.ground),
    ambient: light.ambient,
    lamp: new Color(light.lamp),
    lampPower: light.lampPower,
    // Di luar ruangan, matahari ikut menerangi tribun.
    sun: indoor ? null : { color: new Color(sun.color).multiplyScalar(sun.intensity * 0.75), direction: new Vector3(...sun.position).normalize() },
  }
}

/** Cahaya yang jatuh pada satu titik. Dihitung sekali saat memuat, bukan setiap frame. */
export function irradianceAt(point, normal, light, target = new Color()) {
  target.copy(light.ground).lerp(light.sky, normal.y * 0.5 + 0.5).multiplyScalar(light.ambient)
  if (light.sun) {
    const amount = Math.max(0, normal.dot(light.sun.direction))
    target.r += light.sun.color.r * amount
    target.g += light.sun.color.g * amount
    target.b += light.sun.color.b * amount
  }
  for (const lamp of LAMPS) {
    toLamp.copy(lamp.position).sub(point)
    const range = toLamp.length()
    toLamp.divideScalar(range)
    const facing = toLamp.dot(normal)
    if (facing <= 0) continue
    const cone = Math.min(1, Math.max(0, (-toLamp.dot(lamp.aim) - CONE_OUTER) / (CONE_INNER - CONE_OUTER)))
    const amount = (facing * cone * cone * (3 - 2 * cone) * light.lampPower) / (range * range)
    target.r += light.lamp.r * amount
    target.g += light.lamp.g * amount
    target.b += light.lamp.b * amount
  }
  return target
}

const matrix = new Matrix4()
const quaternion = new Quaternion()
const euler = new Euler()
const position = new Vector3()
const scale = new Vector3()
const point = new Vector3()
const normal = new Vector3()
const glow = new Color()

/**
 * Menggabungkan benda diam menjadi satu geometri dengan cahaya yang sudah dipanggang
 * ke warna vertex, sehingga bisa digambar dengan material paling murah.
 */
export class StaticBatch {
  positions = []
  colors = []
  indices = []
  boxes = new Map()

  constructor(light) {
    this.light = light
  }

  add(geometry, { position: p = [0, 0, 0], rotation = [0, 0, 0], scale: s = [1, 1, 1], color, unlit = false }) {
    matrix.compose(position.set(...p), quaternion.setFromEuler(euler.set(...rotation)), scale.set(...s))
    const offset = this.positions.length / 3
    const source = geometry.attributes
    const albedo = Array.isArray(color) ? new Color(...color) : new Color(color)
    for (let i = 0; i < source.position.count; i++) {
      point.fromBufferAttribute(source.position, i).applyMatrix4(matrix)
      this.positions.push(point.x, point.y, point.z)
      if (unlit) {
        this.colors.push(albedo.r, albedo.g, albedo.b)
        continue
      }
      normal.fromBufferAttribute(source.normal, i).applyQuaternion(quaternion)
      irradianceAt(point, normal, this.light, glow)
      this.colors.push((albedo.r * glow.r) / Math.PI, (albedo.g * glow.g) / Math.PI, (albedo.b * glow.b) / Math.PI)
    }
    for (let i = 0; i < geometry.index.count; i++) this.indices.push(geometry.index.getX(i) + offset)
    return this
  }

  /** Balok panjang dibagi beberapa ruas supaya perubahan cahayanya halus. */
  box(options) {
    const segments = options.scale.map((size) => (options.unlit ? 1 : Math.max(1, Math.round(size / SEGMENT))))
    const key = segments.join()
    if (!this.boxes.has(key)) this.boxes.set(key, new BoxGeometry(1, 1, 1, ...segments))
    return this.add(this.boxes.get(key), options)
  }

  build() {
    const geometry = new BufferGeometry()
    geometry.setAttribute('position', new Float32BufferAttribute(this.positions, 3))
    geometry.setAttribute('color', new Float32BufferAttribute(this.colors, 3))
    geometry.setIndex(this.indices)
    geometry.computeBoundingSphere()
    this.boxes.forEach((box) => box.dispose())
    return geometry
  }
}
