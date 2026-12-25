import { CircleGeometry, IcosahedronGeometry, SphereGeometry, TorusGeometry } from 'three'
import { STADIUM } from '../config/stadium'
import { StaticBatch } from './staticBatch'

const { hallX, hallZ, roofHeight, standsTop } = STADIUM

// Acak tetap, supaya pemandangan sama setiap kali dimuat.
function createRandom(seed) {
  let state = seed
  return () => {
    state = (state * 16807) % 2147483647
    return state / 2147483647
  }
}

/** Geometri tanpa indeks diberi indeks berurutan agar bisa masuk StaticBatch. */
function indexed(geometry) {
  if (!geometry.index) geometry.setIndex(Array.from({ length: geometry.attributes.position.count }, (_, i) => i))
  return geometry
}

/** Titik melingkar di luar tribun. */
function around(random, from, to) {
  const angle = random() * Math.PI * 2
  const reach = from + random() * (to - from)
  return [Math.cos(angle) * (hallX + reach), Math.sin(angle) * (hallZ + reach)]
}

function addDisc(batch, position, radius, color, segments = 32) {
  const disc = new CircleGeometry(radius, segments)
  // Menghadap pusat arena.
  const yaw = Math.atan2(-position[0], -position[2])
  batch.add(disc, { position, rotation: [0, yaw, 0], color, unlit: true })
  disc.dispose()
}

function beach(batch) {
  const random = createRandom(11)
  // Laut di sisi utara, pantai di sisi lain.
  batch.box({ position: [0, -0.4, -78], scale: [200, 0.4, 76], color: '#2f8fa5' })
  batch.box({ position: [0, -0.32, -41.5], scale: [200, 0.4, 3], color: '#f4efe0' })
  batch.box({ position: [0, -0.5, 30], scale: [200, 0.4, 142], color: '#d6ac74' })
  addDisc(batch, [92, 16, -36], 8, [2.4, 1.5, 0.8])
  for (let i = 0; i < 8; i++) {
    batch.box({ position: [60 + i * 4, -0.12, -60 + i * 2 + (random() - 0.5) * 3], scale: [9 - i * 0.6, 0.06, 0.7], color: [1.7, 1.2, 0.8], unlit: true })
  }
  for (let i = 0; i < 30; i++) {
    let [x, z] = around(random, 2, 24)
    if (z < -hallZ - 8) z = -z
    const height = 7 + random() * 5
    const lean = (random() - 0.5) * 0.35
    const turn = random() * Math.PI * 2
    for (let k = 0; k < 5; k++) {
      const bend = lean * k * 0.5
      batch.box({ position: [x + bend * 1.4, (k + 0.5) * (height / 5), z], rotation: [0, turn, -bend * 0.3], scale: [0.42 - k * 0.04, height / 5 + 0.15, 0.42 - k * 0.04], color: '#8a6242' })
    }
    const top = x + lean * 3
    for (let leaf = 0; leaf < 8; leaf++) {
      const angle = turn + (leaf / 8) * Math.PI * 2
      for (const [reach, drop, tilt] of [[0.9, 0.1, 0.15], [2.3, -0.45, -0.45]]) {
        batch.box({
          position: [top + Math.sin(angle) * reach, height + drop, z + Math.cos(angle) * reach],
          rotation: [-tilt, angle, 0],
          scale: [0.62, 0.06, 1.7],
          color: leaf % 2 ? '#3f7a3c' : '#4f8f45',
        })
      }
    }
  }
}

function city(batch) {
  const random = createRandom(29)
  // Tepi atap tempat lapangan berdiri, lalu gedung lain jauh di bawah.
  batch.box({ position: [0, -0.6, 0], scale: [hallX * 2 + 12, 0.8, hallZ * 2 + 12], color: '#2b3142' })
  const glass = ['#2c3a68', '#33447a', '#3a3768', '#26365c']
  const lights = [[1.9, 1.5, 0.8], [0.7, 1.4, 1.9], [1.7, 1.7, 1.8]]
  for (let i = 0; i < 130; i++) {
    const [x, z] = around(random, 14, 62)
    const width = 5 + random() * 7
    const top = -8 + random() ** 2 * 44
    const height = top + 40
    batch.box({ position: [x, top - height / 2, z], scale: [width, height, width], color: glass[i % glass.length] })
    const glow = lights[Math.floor(random() * lights.length)]
    const count = 22 + Math.floor(random() * 26)
    for (let k = 0; k < count; k++) {
      const y = top - 1.4 - random() * Math.min(height - 3, 30)
      if (y < -10) continue
      const offset = (Math.floor(random() * 5) - 2) * (width / 6)
      // Jendela hanya di dua sisi yang menghadap arena.
      const alongX = random() > 0.5
      const at = alongX ? [x + offset, y, z - Math.sign(z) * (width / 2 + 0.05)] : [x - Math.sign(x) * (width / 2 + 0.05), y, z + offset]
      batch.box({ position: at, scale: alongX ? [width / 9, 0.55, 0.05] : [0.05, 0.55, width / 9], color: glow, unlit: true })
    }
    if (top > 20) batch.box({ position: [x, top + 2, z], scale: [0.15, 4, 0.15], color: [2.4, 0.3, 0.25], unlit: true })
  }
  addDisc(batch, [46, 58, -72], 5, [1.5, 1.5, 1.35])
}

function factory(batch) {
  // Pipa besar dan derek di bawah atap, serta tabung reaktor di belakang tribun.
  for (const side of [-1, 1]) {
    for (const [y, size, color] of [[roofHeight - 1.6, 0.7, '#8a5a34'], [roofHeight - 2.6, 0.4, '#6c7278']]) {
      batch.box({ position: [0, y, side * (hallZ - 1.4)], scale: [hallX * 2, size, size], color })
    }
    batch.box({ position: [side * 9, roofHeight - 1.5, 0], scale: [1.1, 0.7, hallZ * 2], color: '#e0a51f' })
    batch.box({ position: [side * 9, roofHeight - 3, side * 6], scale: [0.12, 2.6, 0.12], color: '#30343a' })
    batch.box({ position: [side * 9, roofHeight - 4.5, side * 6], scale: [0.9, 0.6, 0.9], color: '#e0a51f' })
    for (let i = -3; i <= 3; i++) {
      const x = i * 7.6
      const z = side * (hallZ - 1.3)
      batch.box({ position: [x, standsTop + 2.1, z], scale: [1.9, 4.2, 1.6], color: '#454b52' })
      batch.box({ position: [x, standsTop + 2.2, z - side * 0.83], scale: [0.9, 2.8, 0.06], color: i % 2 ? [2.2, 0.85, 0.2] : [0.5, 1.7, 1.9], unlit: true })
    }
  }
  // Garis bahaya kuning-hitam di kaki tribun.
  const { innerX, innerZ } = STADIUM.stands
  for (let i = -24; i < 24; i++) {
    for (const side of [-1, 1]) {
      batch.box({ position: [i * 0.8 + 0.4, 0.5, side * (innerZ - 0.03)], rotation: [0, 0, 0.5], scale: [0.34, 1.15, 0.03], color: i % 2 ? '#f2b61b' : '#1b1917' })
      if (Math.abs(i * 0.8) < innerZ - 0.6) {
        batch.box({ position: [side * (innerX - 0.03), 0.5, i * 0.8 + 0.4], rotation: [0.5, 0, 0], scale: [0.03, 1.15, 0.34], color: i % 2 ? '#f2b61b' : '#1b1917' })
      }
    }
  }
}

function mars(batch) {
  const random = createRandom(47)
  batch.box({ position: [0, -0.5, 0], scale: [210, 0.6, 210], color: '#a3552f' })
  const rock = indexed(new IcosahedronGeometry(1, 0))
  for (let i = 0; i < 90; i++) {
    const [x, z] = around(random, 3, 55)
    const size = 0.8 + random() ** 3 * 9
    batch.add(rock, { position: [x, size * 0.15, z], rotation: [random() * 3, random() * 6, 0], scale: [size * 1.3, size * (0.5 + random() * 0.6), size], color: random() > 0.5 ? '#9a4d2a' : '#7c3b20' })
  }
  // Pegunungan jauh.
  for (let i = 0; i < 26; i++) {
    const angle = (i / 26) * Math.PI * 2
    const size = 10 + random() * 14
    batch.add(rock, { position: [Math.cos(angle) * 88, -2, Math.sin(angle) * 88], rotation: [0.3, random() * 6, 0.2], scale: [size * 1.5, size, size * 1.2], color: '#a9603a' })
  }
  rock.dispose()
  const dome = new SphereGeometry(1, 20, 8, 0, Math.PI * 2, 0, Math.PI / 2)
  for (const [x, z, size] of [[-44, -30, 8], [-58, 4, 11], [48, -34, 9], [58, 18, 7], [-30, 46, 8], [26, 48, 10]]) {
    batch.add(dome, { position: [x, 0, z], scale: [size, size * 0.8, size], color: '#d9dcdf' })
    const yaw = Math.atan2(-x, -z)
    batch.box({ position: [x + Math.sin(yaw) * size, 1.1, z + Math.cos(yaw) * size], rotation: [0, yaw, 0], scale: [2.6, 2.2, 1.6], color: '#b9bfc5' })
    batch.box({ position: [x + Math.sin(yaw) * (size + 0.83), 1.2, z + Math.cos(yaw) * (size + 0.83)], rotation: [0, yaw, 0], scale: [1.4, 1.1, 0.06], color: [0.7, 1.7, 2], unlit: true })
  }
  dome.dispose()
  // Rangka kubah pelindung di atas lapangan.
  const rib = new TorusGeometry(1, 0.0045, 4, 48, Math.PI)
  for (let i = -3; i <= 3; i++) {
    const x = i * 9
    const reach = Math.sqrt(1 - (x / (hallX + 6)) ** 2)
    batch.add(rib, { position: [x, 0, 0], rotation: [0, Math.PI / 2, 0], scale: [(hallZ + 5) * reach, (roofHeight + 8) * reach, 40], color: '#d5d9dc' })
  }
  batch.add(rib, { position: [0, 0, 0], scale: [hallX + 6, roofHeight + 8, 40], color: '#d5d9dc' })
  rib.dispose()
  addDisc(batch, [-60, 46, -66], 3.4, [1.25, 1.05, 0.9])
  addDisc(batch, [-46, 60, -62], 1.6, [1.2, 1.05, 0.95])
}

const BUILDERS = { pantai: beach, kota: city, pabrik: factory, mars }

/** Seluruh pemandangan menjadi satu geometri, jadi hanya satu draw call. */
export function createBackdrop(name, light) {
  const batch = new StaticBatch(light)
  BUILDERS[name](batch)
  return batch.build()
}
