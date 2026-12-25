import { CanvasTexture, Color, MeshLambertMaterial, MirroredRepeatWrapping, SRGBColorSpace } from 'three'
import { DEFAULT_FINISH } from '../config/cosmetics'

const SIZE = 256

/** Acak dengan benih tetap, supaya motif sama di semua layar. */
function seeded(seed) {
  let state = seed
  return () => {
    state = (state * 16807) % 2147483647
    return state / 2147483647
  }
}

function fill(ctx, color) {
  ctx.fillStyle = color
  ctx.fillRect(0, 0, SIZE, SIZE)
}

function blobs(ctx, random, color, amount, size) {
  ctx.fillStyle = color
  for (let i = 0; i < amount; i++) {
    const x = random() * SIZE
    const y = random() * SIZE
    ctx.beginPath()
    for (let k = 0; k < 9; k++) {
      const angle = (k / 9) * Math.PI * 2
      const reach = size * (0.45 + random() * 0.75)
      ctx.lineTo(x + Math.cos(angle) * reach * 1.5, y + Math.sin(angle) * reach * 0.8)
    }
    ctx.fill()
  }
}

/** Garis patah bercabang, untuk retakan es dan lahar. */
function cracks(ctx, random, color, width, amount) {
  ctx.strokeStyle = color
  ctx.lineCap = 'round'
  for (let i = 0; i < amount; i++) {
    let x = random() * SIZE
    let y = random() * SIZE
    let angle = random() * Math.PI * 2
    ctx.beginPath()
    ctx.moveTo(x, y)
    for (let k = 0; k < 7; k++) {
      angle += (random() - 0.5) * 1.5
      x += Math.cos(angle) * 30
      y += Math.sin(angle) * 30
      ctx.lineTo(x, y)
    }
    ctx.lineWidth = width * (0.6 + random() * 0.8)
    ctx.stroke()
  }
}

const camouflage = (base, ...colors) => (ctx, random) => {
  fill(ctx, base)
  for (const color of colors) blobs(ctx, random, color, 15, 27)
}

const PAINTERS = {
  gurun: camouflage('#c9a878', '#a27c4d', '#e2caa0', '#7a5a38'),
  hutan: camouflage('#4f6a3a', '#2f4426', '#7a6238', '#1d2618'),
  karbon(ctx) {
    fill(ctx, '#23272c')
    for (let x = 0; x < SIZE; x += 16) {
      for (let y = 0; y < SIZE; y += 16) {
        ctx.fillStyle = (x + y) % 32 ? '#14171a' : '#4a525b'
        ctx.fillRect(x + 1, y + 1, 14, 14)
        ctx.fillStyle = (x + y) % 32 ? '#262b30' : '#363d44'
        ctx.fillRect(x + 1, y + 9, 14, 6)
      }
    }
  },
  jingga(ctx) {
    fill(ctx, '#f2741f')
    ctx.fillStyle = '#17191c'
    for (let x = -SIZE; x < SIZE; x += 84) {
      ctx.beginPath()
      ctx.moveTo(x, SIZE)
      ctx.lineTo(x + SIZE, 0)
      ctx.lineTo(x + SIZE + 36, 0)
      ctx.lineTo(x + 36, SIZE)
      ctx.fill()
    }
  },
  parang(ctx) {
    fill(ctx, '#1f2f5c')
    ctx.save()
    ctx.translate(SIZE / 2, SIZE / 2)
    ctx.rotate(-Math.PI / 4)
    for (let row = -5; row <= 5; row++) {
      const y = row * 44
      ctx.fillStyle = '#c9a25a'
      ctx.fillRect(-SIZE, y - 3, SIZE * 2, 5)
      for (let x = -SIZE; x < SIZE; x += 30) {
        ctx.fillStyle = '#efe0bd'
        ctx.beginPath()
        ctx.moveTo(x, y + 8)
        ctx.quadraticCurveTo(x + 30, y + 10, x + 22, y + 36)
        ctx.quadraticCurveTo(x + 14, y + 22, x, y + 8)
        ctx.fill()
      }
    }
    ctx.restore()
  },
  digital(ctx, random) {
    const colors = ['#8794a3', '#35506f', '#1b2a3f', '#c3ccd6']
    for (let x = 0; x < SIZE; x += 16) {
      for (let y = 0; y < SIZE; y += 16) {
        const wave = Math.sin(x * 0.045 + 1) + Math.sin(y * 0.06 + x * 0.02) + (random() - 0.5) * 1.6
        ctx.fillStyle = colors[wave > 0.9 ? 3 : wave > 0 ? 0 : wave > -0.9 ? 1 : 2]
        ctx.fillRect(x, y, 16, 16)
      }
    }
  },
  es(ctx, random) {
    fill(ctx, '#cfe9f7')
    blobs(ctx, random, '#a8d6ef', 9, 40)
    cracks(ctx, random, '#ffffff', 5, 12)
    cracks(ctx, random, '#4f9fcd', 2.4, 12)
  },
  coretan(ctx, random) {
    fill(ctx, '#e9ecef')
    for (const color of ['#f2387c', '#14b8a6', '#ffc83d', '#2f6df6']) blobs(ctx, random, color, 3, 30)
    ctx.lineWidth = 7
    ctx.lineCap = 'round'
    for (const color of ['#15171a', '#f2387c', '#2f6df6', '#15171a']) {
      ctx.strokeStyle = color
      const y = random() * SIZE
      ctx.beginPath()
      for (let x = 0; x <= SIZE; x += 16) ctx.lineTo(x, y + Math.sin(x * 0.09 + y) * 22)
      ctx.stroke()
    }
    ctx.fillStyle = '#15171a'
    for (let i = 0; i < 9; i++) {
      const x = random() * SIZE
      const y = random() * SIZE
      ctx.beginPath()
      for (let k = 0; k < 10; k++) {
        const reach = k % 2 ? 6 : 14
        ctx.lineTo(x + Math.cos((k * Math.PI) / 5) * reach, y + Math.sin((k * Math.PI) / 5) * reach)
      }
      ctx.fill()
    }
  },
  naga(ctx) {
    fill(ctx, '#5c0f12')
    const width = 36
    for (let row = 0; row * 22 < SIZE + 40; row++) {
      for (let x = -width; x < SIZE + width; x += width) {
        const left = x + (row % 2 ? width / 2 : 0)
        const y = row * 22
        const shade = ctx.createLinearGradient(0, y - 6, 0, y + 28)
        shade.addColorStop(0, '#7d1216')
        shade.addColorStop(1, '#e5372f')
        ctx.beginPath()
        ctx.arc(left + width / 2, y, width / 2, 0, Math.PI)
        ctx.fillStyle = shade
        ctx.fill()
        ctx.lineWidth = 3
        ctx.strokeStyle = '#f0b93a'
        ctx.stroke()
      }
    }
  },
  sirkuit(ctx, random, isGlow) {
    fill(ctx, isGlow ? '#000' : '#0c2a2a')
    ctx.strokeStyle = ctx.fillStyle = isGlow ? '#19ffc8' : '#1fd8ae'
    ctx.lineWidth = 5
    for (let i = 0; i < 17; i++) {
      let x = Math.floor(random() * 16) * 16
      let y = Math.floor(random() * 16) * 16
      ctx.beginPath()
      ctx.arc(x, y, 7, 0, Math.PI * 2)
      ctx.fill()
      ctx.beginPath()
      ctx.moveTo(x, y)
      for (let k = 0; k < 3; k++) {
        const step = (1 + Math.floor(random() * 4)) * 16 * (random() < 0.5 ? -1 : 1)
        if (k % 2) y += step
        else x += step
        ctx.lineTo(x, y)
      }
      ctx.stroke()
    }
  },
  emas(ctx, random) {
    const shade = ctx.createLinearGradient(0, 0, SIZE, SIZE)
    for (const [at, color] of [[0, '#b97a12'], [0.2, '#ffd75e'], [0.36, '#fff3b8'], [0.5, '#e2a321'], [0.72, '#a86a0c'], [0.88, '#ffe07a'], [1, '#c98a18']]) shade.addColorStop(at, color)
    fill(ctx, shade)
    ctx.globalAlpha = 0.14
    ctx.strokeStyle = '#fff'
    ctx.lineWidth = 1
    for (let i = 0; i < 70; i++) {
      const y = random() * SIZE
      ctx.beginPath()
      ctx.moveTo(0, y)
      ctx.lineTo(SIZE, y)
      ctx.stroke()
    }
    ctx.globalAlpha = 1
  },
  lahar(ctx, random, isGlow) {
    fill(ctx, isGlow ? '#000' : '#1d1716')
    if (!isGlow) blobs(ctx, random, '#2b2220', 10, 34)
    else for (let i = 0; i < 10 * 20; i++) random()
    cracks(ctx, random, '#ff4a0f', 9, 9)
    cracks(ctx, seeded(99), '#ffc04a', 3, 9)
  },
}
/** Seberapa terang motifnya menyala sendiri. Hanya jalur atau retakannya yang menyala. */
const GLOWS = { sirkuit: 1, lahar: 1.2, emas: 0.22 }

function paint(id, isGlow) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = SIZE
  PAINTERS[id](canvas.getContext('2d'), seeded(4201 + id.length * 97), isGlow)
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  texture.wrapS = texture.wrapT = MirroredRepeatWrapping
  texture.anisotropy = 4
  return texture
}

const cache = { [DEFAULT_FINISH]: new MeshLambertMaterial({ vertexColors: true }) }

/** Bahan bagian senjata yang bisa dicat. Dibuat sekali, lalu dipakai semua robot. */
export function finishMaterial(id = DEFAULT_FINISH) {
  if (!cache[id]) {
    cache[id] = new MeshLambertMaterial({ map: paint(id, false) })
    if (GLOWS[id]) {
      const glow = id === 'emas' ? cache[id].map : paint(id, true)
      Object.assign(cache[id], { emissive: new Color('#fff'), emissiveMap: glow, emissiveIntensity: GLOWS[id] })
    }
  }
  return cache[id]
}
