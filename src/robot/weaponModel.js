import { BoxGeometry, Color, ConeGeometry, CylinderGeometry, Float32BufferAttribute, Mesh, MeshBasicMaterial, MeshLambertMaterial, TorusGeometry } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { DEFAULT_FINISH } from '../config/cosmetics'
import { DEFAULT_WEAPON } from '../config/weapons'
import { finishMaterial } from './finishes'

const HALF_PI = Math.PI / 2
const DARK = '#3b424a'
const STEEL = '#8b949d'
const WOOD = '#96562b'
const GRAPHITE = '#565f69'
const OLIVE = '#5b6341'
const SAND = '#a08c63'
// Satu ulangan motif selebar ini, dalam meter.
const MOTIF = 0.3

/**
 * Perakit senjata. Laras menghadap +Z dan +Y ke atas. Titik nol sedikit di belakang genggaman.
 * `cover` = bagian yang ikut dicat, `metal` = bagian yang selalu berwarna logam, `light` = lampu kecil.
 */
class WeaponBuilder {
  parts = { cover: [], metal: [], light: [] }

  add(layer, geometry, color, [x, y, z], [rx = 0, ry = 0, rz = 0] = []) {
    const part = geometry.index ? geometry.toNonIndexed() : geometry
    part.rotateX(rx).rotateY(ry).rotateZ(rz).translate(x, y, z)
    const { position, normal } = part.attributes
    const tint = new Color(color).toArray()
    const colors = new Float32Array(position.count * 3)
    const uvs = new Float32Array(position.count * 2)
    for (let i = 0; i < position.count; i++) {
      colors.set(tint, i * 3)
      // Motif diproyeksikan dari sisi yang paling menghadap, jadi tidak tertarik di mana pun.
      const [nx, ny, nz] = [normal.getX(i), normal.getY(i), normal.getZ(i)].map(Math.abs)
      const u = nz > nx && nz > ny ? position.getX(i) : position.getZ(i)
      const v = ny > nx && ny >= nz ? position.getX(i) : position.getY(i)
      uvs[i * 2] = u / MOTIF
      uvs[i * 2 + 1] = v / MOTIF
    }
    part.setAttribute('color', new Float32BufferAttribute(colors, 3))
    part.setAttribute('uv', new Float32BufferAttribute(uvs, 2))
    this.parts[layer].push(part)
  }

  box(layer, color, size, at, rotation) {
    this.add(layer, new BoxGeometry(...size), color, at, rotation)
  }

  /** Tabung sejajar laras. */
  tube(layer, color, radius, length, at, back = radius, sides = 12) {
    this.add(layer, new CylinderGeometry(radius, back, length, sides), color, at, [HALF_PI])
  }

  /** Gagang kayu ikut dicat, gagang karet tidak. */
  grip(color = DARK) {
    this.box(color === DARK ? 'metal' : 'cover', color, [0.03, 0.1, 0.045], [0, -0.045, 0.045], [0.28])
    this.box('metal', DARK, [0.01, 0.008, 0.06], [0, -0.028, 0.105])
    this.box('metal', DARK, [0.01, 0.03, 0.006], [0, -0.014, 0.134])
  }

  sight(z, y, height = 0.032) {
    this.box('metal', DARK, [0.008, height, 0.012], [0, y + height / 2, z])
  }

  /** Magazen melengkung ke depan, disusun dari beberapa ruas. */
  curvedMagazine(color, z, { bend = 0.17, links = 5 } = {}) {
    let y = -0.005
    let along = z
    for (let i = 0; i < links; i++) {
      const angle = -bend * i
      this.box('cover', color, [0.026, 0.045, 0.054 - i * 0.001], [0, y - 0.018, along], [angle])
      y -= Math.cos(angle) * 0.034
      along += Math.sin(-angle) * 0.034
    }
  }

  scope(z, y, length = 0.17) {
    this.tube('metal', DARK, 0.017, length, [0, y, z])
    this.tube('metal', DARK, 0.026, 0.045, [0, y, z + length / 2], 0.018)
    this.tube('metal', DARK, 0.022, 0.035, [0, y, z - length / 2], 0.022)
    this.box('metal', GRAPHITE, [0.014, 0.03, 0.018], [0, y - 0.024, z + 0.04])
    this.box('metal', GRAPHITE, [0.014, 0.03, 0.018], [0, y - 0.024, z - 0.04])
    this.tube('light', '#ffffff', 0.019, 0.004, [0, y, z + length / 2 + 0.023])
  }

  build() {
    return Object.fromEntries(
      Object.entries(this.parts).map(([layer, parts]) => {
        const merged = parts.length ? mergeGeometries(parts) : null
        parts.forEach((part) => part.dispose())
        return [layer, merged]
      }),
    )
  }
}

/** Rancangan sendiri dengan bentuk khas tiap jenis, bukan tiruan merek tertentu. */
const DESIGNS = {
  serbu(b) {
    b.box('cover', WOOD, [0.036, 0.06, 0.19], [0, 0.02, -0.16], [-0.1])
    b.box('metal', DARK, [0.038, 0.088, 0.014], [0, 0.01, -0.258], [-0.1])
    b.box('cover', GRAPHITE, [0.042, 0.062, 0.25], [0, 0.038, 0.06])
    b.tube('cover', GRAPHITE, 0.021, 0.2, [0, 0.068, 0.045])
    b.box('cover', WOOD, [0.046, 0.05, 0.16], [0, 0.036, 0.262])
    b.tube('cover', WOOD, 0.018, 0.13, [0, 0.076, 0.25])
    b.tube('metal', STEEL, 0.0105, 0.28, [0, 0.04, 0.47])
    b.tube('metal', DARK, 0.012, 0.07, [0, 0.076, 0.345])
    b.tube('metal', DARK, 0.016, 0.045, [0, 0.04, 0.6], 0.013)
    b.sight(0.53, 0.045, 0.055)
    b.sight(0.16, 0.085, 0.018)
    b.box('metal', STEEL, [0.012, 0.012, 0.03], [-0.026, 0.055, 0.1])
    b.curvedMagazine('#4b3a2c', 0.15)
    b.grip(WOOD)
  },
  karabin(b) {
    b.tube('metal', DARK, 0.014, 0.12, [0, 0.042, -0.1])
    b.box('cover', GRAPHITE, [0.036, 0.09, 0.1], [0, 0.024, -0.205], [-0.06])
    b.box('metal', DARK, [0.038, 0.1, 0.012], [0, 0.02, -0.26], [-0.06])
    b.box('cover', GRAPHITE, [0.042, 0.07, 0.22], [0, 0.042, 0.06])
    b.box('cover', GRAPHITE, [0.048, 0.05, 0.2], [0, 0.048, 0.27])
    for (const z of [0.2, 0.235, 0.27, 0.305, 0.34]) b.box('metal', DARK, [0.052, 0.012, 0.016], [0, 0.048, z])
    b.box('metal', DARK, [0.02, 0.012, 0.42], [0, 0.082, 0.16])
    b.tube('metal', STEEL, 0.01, 0.18, [0, 0.048, 0.45])
    b.tube('metal', DARK, 0.015, 0.05, [0, 0.048, 0.555])
    b.box('metal', DARK, [0.034, 0.042, 0.05], [0, 0.108, 0.08])
    b.box('light', '#fff', [0.022, 0.026, 0.004], [0, 0.112, 0.106])
    b.sight(0.36, 0.085, 0.035)
    b.curvedMagazine('#33393f', 0.14, { bend: 0.07, links: 4 })
    b.box('metal', DARK, [0.024, 0.07, 0.028], [0, -0.005, 0.3], [-0.12])
    b.grip()
  },
  smg(b) {
    b.box('metal', DARK, [0.01, 0.012, 0.16], [0.016, 0.05, -0.12])
    b.box('metal', DARK, [0.01, 0.012, 0.16], [-0.016, 0.05, -0.12])
    b.box('metal', DARK, [0.044, 0.07, 0.012], [0, 0.03, -0.2])
    b.box('cover', '#4a5058', [0.046, 0.08, 0.24], [0, 0.035, 0.08])
    b.box('cover', '#4a5058', [0.04, 0.045, 0.07], [0, 0.042, 0.23])
    b.tube('metal', STEEL, 0.011, 0.08, [0, 0.045, 0.3])
    b.tube('metal', DARK, 0.017, 0.05, [0, 0.045, 0.335])
    b.box('cover', '#33393f', [0.024, 0.18, 0.034], [0, -0.075, 0.14], [0.05])
    b.box('metal', DARK, [0.022, 0.06, 0.026], [0, -0.01, 0.235], [-0.1])
    b.box('metal', DARK, [0.02, 0.012, 0.16], [0, 0.08, 0.08])
    b.sight(0.21, 0.08)
    b.sight(0.0, 0.08, 0.024)
    b.grip()
  },
  gentel(b) {
    b.box('cover', WOOD, [0.036, 0.065, 0.2], [0, 0.012, -0.155], [-0.16])
    b.box('metal', DARK, [0.038, 0.09, 0.014], [0, -0.006, -0.256], [-0.16])
    b.box('cover', GRAPHITE, [0.044, 0.07, 0.2], [0, 0.036, 0.05])
    b.tube('metal', STEEL, 0.0165, 0.44, [0, 0.056, 0.36])
    b.tube('metal', DARK, 0.0155, 0.36, [0, 0.02, 0.32])
    b.tube('cover', WOOD, 0.029, 0.15, [0, 0.024, 0.32])
    for (const z of [0.27, 0.3, 0.33, 0.36]) b.tube('metal', '#5c351b', 0.0305, 0.006, [0, 0.024, z])
    b.box('metal', DARK, [0.02, 0.03, 0.016], [0, 0.036, 0.5])
    b.sight(0.56, 0.07, 0.014)
    for (const z of [0.0, 0.03, 0.06, 0.09]) b.add('metal', new CylinderGeometry(0.0095, 0.0095, 0.05, 8), '#d2362b', [-0.031, 0.036, z])
    b.grip(WOOD)
  },
  runduk(b) {
    b.box('cover', OLIVE, [0.042, 0.07, 0.2], [0, 0.018, -0.16], [-0.07])
    b.box('cover', OLIVE, [0.034, 0.022, 0.11], [0, 0.066, -0.14])
    b.box('metal', DARK, [0.044, 0.1, 0.018], [0, 0.01, -0.266], [-0.07])
    b.box('cover', OLIVE, [0.048, 0.056, 0.42], [0, 0.026, 0.16])
    b.tube('metal', GRAPHITE, 0.02, 0.24, [0, 0.058, 0.06])
    b.tube('metal', STEEL, 0.0125, 0.46, [0, 0.058, 0.56], 0.016)
    b.box('metal', DARK, [0.034, 0.03, 0.06], [0, 0.058, 0.8])
    b.box('metal', STEEL, [0.05, 0.01, 0.012], [-0.04, 0.056, 0.0], [0, 0, 0.5])
    b.box('cover', '#3a4030', [0.028, 0.07, 0.07], [0, -0.03, 0.15])
    b.scope(0.07, 0.116, 0.2)
    b.box('metal', DARK, [0.01, 0.14, 0.012], [0.035, -0.05, 0.36], [0, 0, 0.42])
    b.box('metal', DARK, [0.01, 0.14, 0.012], [-0.035, -0.05, 0.36], [0, 0, -0.42])
    b.grip()
  },
  mesin(b) {
    b.box('cover', SAND, [0.04, 0.075, 0.18], [0, 0.02, -0.16], [-0.05])
    b.box('metal', DARK, [0.042, 0.095, 0.014], [0, 0.016, -0.252], [-0.05])
    b.box('cover', SAND, [0.056, 0.082, 0.28], [0, 0.036, 0.07])
    b.box('metal', DARK, [0.05, 0.016, 0.2], [0, 0.084, 0.07])
    b.box('cover', SAND, [0.05, 0.05, 0.16], [0, 0.036, 0.28])
    b.tube('metal', GRAPHITE, 0.02, 0.26, [0, 0.05, 0.46])
    for (const z of [0.38, 0.42, 0.46, 0.5, 0.54]) b.tube('metal', DARK, 0.0235, 0.012, [0, 0.05, z])
    b.tube('metal', STEEL, 0.012, 0.12, [0, 0.05, 0.62])
    b.tube('metal', DARK, 0.018, 0.045, [0, 0.05, 0.665], 0.013)
    b.box('cover', '#6b6a45', [0.085, 0.11, 0.11], [0.012, -0.06, 0.15])
    for (let i = 0; i < 5; i++) b.tube('metal', '#d6a742', 0.0065, 0.05, [0.03 + i * 0.006, 0.05 - i * 0.012, 0.13], 0.0065, 6)
    b.box('metal', DARK, [0.01, 0.17, 0.012], [0.05, -0.04, 0.55], [0, 0, 0.5])
    b.box('metal', DARK, [0.01, 0.17, 0.012], [-0.05, -0.04, 0.55], [0, 0, -0.5])
    b.box('metal', DARK, [0.012, 0.014, 0.12], [0, 0.125, 0.24])
    b.box('metal', DARK, [0.012, 0.04, 0.012], [0, 0.105, 0.19])
    b.sight(0.62, 0.055, 0.045)
    b.grip()
  },
  dorong(b) {
    b.tube('metal', DARK, 0.014, 0.12, [0, 0.03, -0.11])
    b.box('cover', OLIVE, [0.036, 0.09, 0.08], [0, 0.012, -0.2])
    b.box('cover', OLIVE, [0.05, 0.07, 0.12], [0, 0.035, 0.0])
    b.tube('cover', '#4a5136', 0.074, 0.15, [0, 0.036, 0.14], 0.074, 18)
    b.tube('metal', DARK, 0.077, 0.014, [0, 0.036, 0.068], 0.077, 18)
    b.tube('metal', DARK, 0.077, 0.014, [0, 0.036, 0.212], 0.077, 18)
    for (let i = 0; i < 6; i++) {
      const angle = (i / 6) * Math.PI * 2
      b.tube('metal', '#d6a742', 0.02, 0.006, [Math.cos(angle) * 0.047, 0.036 + Math.sin(angle) * 0.047, 0.222])
    }
    b.tube('metal', GRAPHITE, 0.031, 0.2, [0, 0.07, 0.31])
    b.tube('metal', DARK, 0.036, 0.024, [0, 0.07, 0.405])
    b.box('metal', DARK, [0.026, 0.09, 0.032], [0, -0.0, 0.3], [-0.1])
    b.box('metal', DARK, [0.016, 0.012, 0.2], [0, 0.118, 0.1])
    b.box('metal', DARK, [0.03, 0.036, 0.04], [0, 0.14, 0.06])
    b.box('light', '#fff', [0.02, 0.022, 0.004], [0, 0.144, 0.082])
    b.grip()
  },
  roket(b) {
    b.tube('cover', OLIVE, 0.036, 0.62, [0, 0.07, 0.06])
    b.tube('metal', DARK, 0.036, 0.09, [0, 0.07, -0.29], 0.062)
    b.tube('cover', WOOD, 0.043, 0.16, [0, 0.07, 0.02])
    b.tube('metal', GRAPHITE, 0.041, 0.03, [0, 0.07, 0.36])
    b.tube('cover', '#4a5136', 0.05, 0.09, [0, 0.07, 0.43], 0.03)
    b.add('cover', new ConeGeometry(0.05, 0.13, 14), '#4a5136', [0, 0.07, 0.54], [HALF_PI])
    b.tube('metal', '#d6a742', 0.008, 0.03, [0, 0.07, 0.61])
    b.box('metal', DARK, [0.026, 0.08, 0.03], [0, -0.0, 0.22], [-0.08])
    b.box('metal', DARK, [0.03, 0.05, 0.17], [0, 0.018, 0.08])
    b.box('metal', DARK, [0.02, 0.03, 0.03], [0, 0.03, 0.22])
    b.box('metal', DARK, [0.014, 0.03, 0.04], [0.045, 0.105, 0.14])
    b.box('light', '#fff', [0.012, 0.018, 0.004], [0.045, 0.112, 0.162])
    b.grip(WOOD)
  },
  magnet(b) {
    b.box('cover', '#4b4f7a', [0.036, 0.06, 0.13], [0, 0.03, -0.13])
    b.box('cover', '#4b4f7a', [0.056, 0.082, 0.24], [0, 0.036, 0.06])
    b.add('metal', new CylinderGeometry(0.06, 0.06, 0.034, 16), GRAPHITE, [0.045, 0.036, 0.08], [0, 0, HALF_PI])
    for (const x of [0.03, 0.045, 0.06]) b.add('metal', new TorusGeometry(0.058, 0.007, 6, 18), '#d6a742', [x, 0.036, 0.08], [0, HALF_PI])
    b.tube('metal', STEEL, 0.02, 0.12, [0, 0.04, 0.24])
    b.add('metal', new TorusGeometry(0.066, 0.02, 8, 18, Math.PI), '#c9402f', [0, 0.04, 0.35], [-HALF_PI, 0, HALF_PI])
    b.tube('metal', '#c9402f', 0.02, 0.05, [0, 0.106, 0.375])
    b.tube('metal', '#c9402f', 0.02, 0.05, [0, -0.026, 0.375])
    b.tube('metal', STEEL, 0.021, 0.03, [0, 0.106, 0.415])
    b.tube('metal', STEEL, 0.021, 0.03, [0, -0.026, 0.415])
    b.box('light', '#fff', [0.06, 0.014, 0.12], [0, 0.056, 0.06])
    b.grip()
  },
  pulsa(b) {
    b.box('cover', '#59636f', [0.036, 0.07, 0.15], [0, 0.026, -0.14], [-0.06])
    b.box('cover', '#59636f', [0.056, 0.086, 0.26], [0, 0.038, 0.07])
    b.box('cover', '#59636f', [0.044, 0.04, 0.16], [0, 0.03, 0.27])
    b.tube('metal', STEEL, 0.014, 0.22, [0.019, 0.066, 0.3])
    b.tube('metal', STEEL, 0.014, 0.22, [-0.019, 0.066, 0.3])
    b.tube('metal', DARK, 0.018, 0.03, [0.019, 0.066, 0.405])
    b.tube('metal', DARK, 0.018, 0.03, [-0.019, 0.066, 0.405])
    b.box('metal', DARK, [0.034, 0.08, 0.06], [0, -0.03, 0.15])
    b.box('light', '#fff', [0.037, 0.05, 0.012], [0, -0.03, 0.15])
    b.box('light', '#fff', [0.06, 0.014, 0.18], [0, 0.052, 0.07])
    b.grip()
  },
}
const LIGHTS = { magnet: '#c79bff', pulsa: '#7df0c4', runduk: '#9fd4ff', karabin: '#ff5a3d', dorong: '#ff5a3d', roket: '#7df0c4' }

const metal = new MeshLambertMaterial({ vertexColors: true })
const lights = {}
const cache = {}

function partsFor(id) {
  if (!cache[id]) {
    const builder = new WeaponBuilder()
    DESIGNS[id](builder)
    cache[id] = builder.build()
    lights[id] = new MeshBasicMaterial({ color: LIGHTS[id] ?? '#ffffff' })
  }
  return cache[id]
}

/** Panjang senjata dan titik tengahnya, supaya bisa dipajang pas di tengah. */
export function weaponExtent(id) {
  const { cover, metal: frame } = partsFor(id)
  for (const part of [cover, frame]) if (!part.boundingBox) part.computeBoundingBox()
  const from = Math.min(cover.boundingBox.min.z, frame.boundingBox.min.z)
  const to = Math.max(cover.boundingBox.max.z, frame.boundingBox.max.z)
  return { length: to - from, middle: (from + to) / 2 }
}

/** Senjata yang bisa diganti bentuk dan motifnya tanpa membuat objek baru. */
export class WeaponModel {
  id = null
  finish = null

  constructor() {
    this.mesh = new Mesh(undefined, metal)
    this.cover = new Mesh()
    this.light = new Mesh()
    this.mesh.add(this.cover, this.light)
    for (const mesh of [this.mesh, this.cover, this.light]) mesh.frustumCulled = false
    this.show(DEFAULT_WEAPON)
  }

  show(id, finish = DEFAULT_FINISH) {
    if (this.id !== id) {
      this.id = id
      const parts = partsFor(id)
      this.mesh.geometry = parts.metal
      this.cover.geometry = parts.cover
      this.light.visible = Boolean(parts.light)
      if (parts.light) this.light.geometry = parts.light
      this.light.material = lights[id]
    }
    if (this.finish === finish) return
    this.finish = finish
    this.cover.material = finishMaterial(finish)
  }
}
