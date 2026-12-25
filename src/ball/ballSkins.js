import { CanvasTexture, Color, MeshLambertMaterial, RepeatWrapping, SphereGeometry, SRGBColorSpace } from 'three'
import { BALL } from '../config/ball'
import { DEFAULT_BALL } from '../config/cosmetics'
import { createClassicBall } from './classicBall'

const WIDTH = 512
// Motif berderau berat dihitung, dan tetap halus di resolusi separuhnya.
const SOFT_WIDTH = 256
const SOFT = ['semangka', 'planet', 'lava', 'kutub', 'supernova']
const TAU = Math.PI * 2

/** Warna dicampur langsung dalam sRGB, sama seperti isi canvas. */
const rgb = (hex) => [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16))
const mix = (a, b, t) => a.map((value, i) => value + (b[i] - value) * t)
const clamp01 = (value) => Math.min(1, Math.max(0, value))
const step = (from, to, value) => {
  const t = clamp01((value - from) / (to - from))
  return t * t * (3 - 2 * t)
}

// ---------- Derau 3D, supaya motif menyambung di seluruh permukaan bola ----------

const hash = (x, y, z) => {
  const value = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453
  return value - Math.floor(value)
}
const ease = (t) => t * t * (3 - 2 * t)
const lerp = (a, b, t) => a + (b - a) * t
function noise(x, y, z) {
  const ix = Math.floor(x)
  const iy = Math.floor(y)
  const iz = Math.floor(z)
  const fx = ease(x - ix)
  const fy = ease(y - iy)
  const edge = (dy, dz) => lerp(hash(ix, iy + dy, iz + dz), hash(ix + 1, iy + dy, iz + dz), fx)
  return lerp(lerp(edge(0, 0), edge(1, 0), fy), lerp(edge(0, 1), edge(1, 1), fy), ease(z - iz))
}
const cloud = (x, y, z) => noise(x, y, z) * 0.55 + noise(x * 2.1, y * 2.1, z * 2.1) * 0.3 + noise(x * 4.3, y * 4.3, z * 4.3) * 0.15

/** Jarak ke retakan: 0 tepat di garisnya. Sel Voronoi pada permukaan bola. */
function createCracks(scale) {
  const seeds = new Map()
  const seedOf = (x, y, z) => {
    const key = ((x + 32) * 64 + y + 32) * 64 + z + 32
    let seed = seeds.get(key)
    if (!seed) {
      seed = [x + hash(x, y, z), y + hash(y, z, x), z + hash(z, x, y)]
      seeds.set(key, seed)
    }
    return seed
  }
  return (x, y, z) => {
    const px = x * scale
    const py = y * scale
    const pz = z * scale
    const [cx, cy, cz] = [Math.floor(px), Math.floor(py), Math.floor(pz)]
    let near = 9
    let second = 9
    for (let ix = cx - 1; ix <= cx + 1; ix++) for (let iy = cy - 1; iy <= cy + 1; iy++) for (let iz = cz - 1; iz <= cz + 1; iz++) {
      const seed = seedOf(ix, iy, iz)
      const distance = (seed[0] - px) ** 2 + (seed[1] - py) ** 2 + (seed[2] - pz) ** 2
      if (distance < near) {
        second = near
        near = distance
      } else if (distance < second) second = distance
    }
    return Math.sqrt(second) - Math.sqrt(near)
  }
}

// ---------- Motif: arah dari pusat bola (x, y, z) menjadi warna ----------

const PAINTS = {
  karet() {
    const orange = rgb('#ff6a13')
    const seam = rgb('#fff3e6')
    return ({ x, y, z }) => {
      const line = Math.min(Math.abs(x), Math.abs(y), Math.abs(z))
      return mix(seam, orange, step(0.045, 0.06, line))
    }
  },
  plastik() {
    const colors = [rgb('#13a04a'), rgb('#f7f7f2'), rgb('#13a04a'), rgb('#f7f7f2'), rgb('#e8342c'), rgb('#f7f7f2')]
    return ({ u, y }) => {
      const turn = u * 6 + y * 0.9 + 12
      const index = Math.floor(turn) % 6
      return mix(colors[(index + 5) % 6], colors[index], step(0, 0.04, turn % 1))
    }
  },
  takraw() {
    const cane = rgb('#d9a35a')
    const light = rgb('#f0cb8b')
    const hole = rgb('#4a2c12')
    // Tiga pasang pita rotan saling silang.
    const bands = [[1, 0, 0], [0, 1, 0], [0, 0, 1], [0.577, 0.577, 0.577], [-0.577, 0.577, 0.577], [0.577, -0.577, 0.577]]
    return ({ x, y, z }) => {
      let best = 1
      for (const [a, b, c] of bands) best = Math.min(best, Math.abs(x * a + y * b + z * c))
      if (best > 0.2) return hole
      const strand = Math.abs(((best / 0.2) * 3) % 1 - 0.5) * 2
      return mix(light, cane, strand * strand)
    }
  },
  semangka() {
    const dark = rgb('#0f4d22')
    const light = rgb('#7cc552')
    const stem = rgb('#8a6a3a')
    return ({ x, y, z, u }) => {
      const wobble = (cloud(x * 3 + 5, y * 3, z * 3) - 0.5) * 0.9
      const stripe = Math.abs(((u * 9 + wobble + 9) % 1) - 0.5) * 2
      const color = mix(dark, light, step(0.32, 0.5, stripe))
      return mix(stem, color, step(0.985, 0.98, Math.abs(y)))
    }
  },
  disko() {
    const tints = [rgb('#ff8ad1'), rgb('#8ad7ff'), rgb('#ffe28a')]
    const mirror = rgb('#ffffff')
    const shade = rgb('#7d8790')
    const gap = rgb('#2b3036')
    return ({ v, u }) => {
      const row = Math.floor(v * 16)
      const tiles = Math.max(3, Math.round(Math.sin(((row + 0.5) / 16) * Math.PI) * 32))
      const column = Math.floor(u * tiles)
      const edge = Math.min((v * 16) % 1, 1 - ((v * 16) % 1), (u * tiles) % 1, 1 - ((u * tiles) % 1))
      const shine = hash(row, column, 3)
      const tint = tints[Math.floor(hash(column, row, 9) * 3)]
      const color = mix(mix(shade, mirror, shine), tint, shine > 0.55 ? 0.55 : 0.1)
      return mix(gap, color, step(0.05, 0.12, edge))
    }
  },
  planet() {
    const deep = rgb('#0d4fa8')
    const shallow = rgb('#2f9fd8')
    const land = rgb('#4da850')
    const hill = rgb('#c9b06a')
    const white = rgb('#ffffff')
    return ({ x, y, z }) => {
      const height = cloud(x * 1.9 + 7, y * 1.9 + 3, z * 1.9)
      let color = height > 0.52 ? mix(land, hill, step(0.55, 0.68, height)) : mix(deep, shallow, step(0.38, 0.52, height))
      color = mix(color, white, step(0.8, 0.88, Math.abs(y) + (height - 0.5) * 0.3))
      return mix(color, white, step(0.56, 0.7, cloud(x * 2.6 - 4, y * 5, z * 2.6)) * 0.85)
    }
  },
  lava() {
    const rock = rgb('#2a1712')
    const hot = rgb('#ff5a10')
    const core = rgb('#ffe27a')
    const crack = createCracks(2.6)
    return ({ x, y, z }) => {
      const wide = (cloud(x * 2, y * 2, z * 2) - 0.3) * 0.5
      const gap = crack(x + 4, y + 4, z + 4)
      return mix(mix(core, hot, step(0.02, 0.1 + wide * 0.4, gap)), rock, step(0.08 + wide * 0.4, 0.2 + wide * 0.6, gap))
    }
  },
  kutub() {
    const ice = rgb('#bdeefc')
    const deep = rgb('#4fb4e0')
    const line = rgb('#ffffff')
    const crack = createCracks(2.1)
    return ({ x, y, z }) => {
      const base = mix(deep, ice, step(0.3, 0.7, cloud(x * 2.2 + 1, y * 2.2, z * 2.2)))
      return mix(line, base, step(0.015, 0.07, crack(x + 9, y + 2, z + 5)))
    }
  },
  supernova() {
    const night = rgb('#1c0f45')
    const violet = rgb('#9a3cff')
    const pink = rgb('#ff6fc8')
    const gold = rgb('#ffe9a3')
    return ({ x, y, z, u }) => {
      const swirl = cloud(x * 2 + Math.sin(y * 4) * 0.8, y * 2.4, z * 2 + Math.cos(y * 4) * 0.8)
      const arm = 0.5 + 0.5 * Math.sin((u * 3 + y * 1.4) * TAU + swirl * 5)
      let color = mix(night, violet, step(0.25, 0.85, arm * 0.7 + swirl * 0.4))
      color = mix(color, pink, step(0.72, 1, arm) * 0.7)
      // Bintang bulat di tengah sebagian sel.
      const cell = [x, y, z].map((value) => value * 9 + 40)
      const [cx, cy, cz] = cell.map(Math.floor)
      const away = Math.hypot(cell[0] - cx - 0.5, cell[1] - cy - 0.5, cell[2] - cz - 0.5)
      return mix(color, gold, hash(cx, cy, cz) > 0.72 ? step(0.34, 0.16, away) : 0)
    }
  },
}

/** Skin yang memancarkan cahaya sendiri. */
const GLOW = { lava: 0.95, kutub: 0.3, supernova: 0.85, disko: 0.25 }

function paintTexture(id) {
  const width = SOFT.includes(id) ? SOFT_WIDTH : WIDTH
  const height = width / 2
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  const image = ctx.createImageData(width, height)
  const paint = PAINTS[id]()
  for (let row = 0; row < height; row++) {
    const v = (row + 0.5) / height
    const y = Math.cos(v * Math.PI)
    const ring = Math.sin(v * Math.PI)
    for (let column = 0; column < width; column++) {
      const u = (column + 0.5) / width
      const color = paint({ x: Math.cos(u * TAU) * ring, y, z: Math.sin(u * TAU) * ring, u, v })
      const at = (row * width + column) * 4
      image.data[at] = color[0]
      image.data[at + 1] = color[1]
      image.data[at + 2] = color[2]
      image.data[at + 3] = 255
    }
  }
  ctx.putImageData(image, 0, 0)
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  texture.wrapS = RepeatWrapping
  texture.anisotropy = 4
  return texture
}

/** Bentuk dan bahan bola untuk satu skin. Motifnya digambar sekali saat dipakai. */
export function createBallSkin(id) {
  if (id === DEFAULT_BALL) return createClassicBall()
  const map = paintTexture(id)
  const material = new MeshLambertMaterial({ map })
  if (GLOW[id]) Object.assign(material, { emissive: new Color('#ffffff'), emissiveMap: map, emissiveIntensity: GLOW[id] })
  const geometry = new SphereGeometry(BALL.radius, 40, 26)
  return {
    geometry,
    material,
    dispose() {
      geometry.dispose()
      material.dispose()
      map.dispose()
    },
  }
}
