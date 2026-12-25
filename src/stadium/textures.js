import { CanvasTexture, RepeatWrapping, SRGBColorSpace } from 'three'
import { FIELD } from '../config/field'
import { TEAMS } from '../config/teams'
import { formatClock } from '../match/math'

const FONT = '"Arial Narrow", "Roboto Condensed", "Helvetica Neue", Arial, sans-serif'

function createCanvas(width, height) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  return [canvas, canvas.getContext('2d')]
}

// Acak berbasis seed, supaya tampilan sama setiap kali dimuat.
function createRandom(seed) {
  let state = seed
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0
    return state / 4294967296
  }
}

function toColorTexture(canvas, anisotropy = 4) {
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  texture.anisotropy = anisotropy
  return texture
}

const PITCH_TILE = 5
const TILE_SIZE = 1024

/** Menggambar goresan pendek acak yang menyambung di tepi petak. */
function drawStrokes(ctx, random, detail, { count, length, slant, width, strength = 1 }) {
  ctx.lineWidth = width
  for (let i = 0; i < count; i++) {
    const x = random() * TILE_SIZE
    const y = random() * TILE_SIZE
    const tone = random()
    const alpha = Math.abs(tone - 0.5) * strength
    ctx.strokeStyle = `rgba(${tone > 0.5 ? detail[0] : detail[1]},${alpha})`
    const dx = (random() - 0.5) * slant
    const dy = length * (0.4 + random() * 0.8)
    ctx.beginPath()
    for (const wrap of y + dy > TILE_SIZE ? [0, -TILE_SIZE] : [0]) {
      ctx.moveTo(x, y + wrap)
      ctx.lineTo(x + dx, y + dy + wrap)
    }
    ctx.stroke()
  }
}

/** Gundukan lembut untuk pasir dan debu, juga menyambung di tepi. */
function drawMounds(ctx, random, detail, count) {
  for (let i = 0; i < count; i++) {
    const x = random() * TILE_SIZE
    const y = random() * TILE_SIZE
    const radius = 20 + random() * 60
    const tone = random() > 0.5 ? detail[0] : detail[1]
    for (const ox of [0, -TILE_SIZE, TILE_SIZE]) {
      for (const oy of [0, -TILE_SIZE, TILE_SIZE]) {
        if (x + ox + radius < 0 || x + ox - radius > TILE_SIZE || y + oy + radius < 0 || y + oy - radius > TILE_SIZE) continue
        const fade = ctx.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, radius)
        fade.addColorStop(0, `rgba(${tone},0.13)`)
        fade.addColorStop(1, `rgba(${tone},0)`)
        ctx.fillStyle = fade
        ctx.fillRect(x + ox - radius, y + oy - radius, radius * 2, radius * 2)
      }
    }
  }
}

const SURFACES = {
  rumput: (ctx, random, detail) => drawStrokes(ctx, random, detail, { count: 26000, length: 11, slant: 6, width: 1.4, strength: 0.42 }),
  pasir: (ctx, random, detail) => {
    drawMounds(ctx, random, detail, 90)
    drawStrokes(ctx, random, detail, { count: 22000, length: 2.5, slant: 2, width: 1.8, strength: 0.5 })
  },
  debu: (ctx, random, detail) => {
    drawMounds(ctx, random, detail, 120)
    drawStrokes(ctx, random, detail, { count: 14000, length: 3, slant: 3, width: 2, strength: 0.45 })
  },
  keras: (ctx, random, detail) => {
    drawStrokes(ctx, random, detail, { count: 9000, length: 2, slant: 2, width: 1.2, strength: 0.3 })
    ctx.strokeStyle = `rgba(${detail[1]},0.55)`
    ctx.lineWidth = 3
    ctx.strokeRect(0, 0, TILE_SIZE / 2, TILE_SIZE / 2)
    ctx.strokeRect(TILE_SIZE / 2, TILE_SIZE / 2, TILE_SIZE / 2, TILE_SIZE / 2)
  },
  baja: (ctx, random, detail) => {
    drawStrokes(ctx, random, detail, { count: 7000, length: 34, slant: 1, width: 1, strength: 0.16 })
    // Pelat lantai dengan sambungan dan baut di setiap sudut.
    const plate = TILE_SIZE / 2
    for (const [x, y] of [[0, 0], [plate, 0], [0, plate], [plate, plate]]) {
      ctx.strokeStyle = `rgba(${detail[1]},0.75)`
      ctx.lineWidth = 5
      ctx.strokeRect(x, y, plate, plate)
      ctx.fillStyle = `rgba(${detail[0]},0.35)`
      for (const [bx, by] of [[28, 28], [plate - 28, 28], [28, plate - 28], [plate - 28, plate - 28]]) {
        ctx.beginPath()
        ctx.arc(x + bx, y + by, 8, 0, Math.PI * 2)
        ctx.fill()
      }
    }
  },
}

/** Petak lantai 5 x 5 m berisi satu jalur terang dan satu jalur gelap, diulang di seluruh lapangan. */
export function createPitchTexture({ surface, base, detail }, anisotropy) {
  const [canvas, ctx] = createCanvas(TILE_SIZE, TILE_SIZE)
  base.forEach((color, index) => {
    ctx.fillStyle = color
    ctx.fillRect((index * TILE_SIZE) / 2, 0, TILE_SIZE / 2, TILE_SIZE)
  })
  SURFACES[surface](ctx, createRandom(7), detail)
  const texture = toColorTexture(canvas, anisotropy)
  texture.wrapS = texture.wrapT = RepeatWrapping
  texture.repeat.set(FIELD.length / PITCH_TILE, FIELD.width / PITCH_TILE)
  return texture
}

/** Satu kotak jaring gawang. Pengulangannya diatur lewat UV geometri. */
export function createNetTexture() {
  const size = 64
  const [canvas, ctx] = createCanvas(size, size)
  ctx.strokeStyle = '#ffffff'
  ctx.lineWidth = 9
  ctx.strokeRect(0, 0, size, size)
  const texture = toColorTexture(canvas)
  texture.wrapS = texture.wrapT = RepeatWrapping
  return texture
}

/** Panel papan pembatas dengan identitas arena sendiri. */
export function createBoardTexture(team, anisotropy, text = 'ROBO SOCCER ARENA') {
  const [canvas, ctx] = createCanvas(1024, 128)
  const isTeamA = team === TEAMS.A
  ctx.fillStyle = team.primary
  ctx.fillRect(0, 0, 1024, 128)

  ctx.fillStyle = team.accent
  ctx.beginPath()
  ctx.moveTo(0, 0)
  ctx.lineTo(150, 0)
  ctx.lineTo(96, 128)
  ctx.lineTo(0, 128)
  ctx.fill()

  // Skala ukur, detail khas peralatan teknik.
  ctx.fillStyle = team.joint
  for (let i = 0; i < 9; i++) ctx.fillRect(16 + i * 11, 20, 3, i % 4 === 0 ? 34 : 18)

  ctx.fillStyle = isTeamA ? team.joint : '#e6ebf0'
  ctx.font = `700 74px ${FONT}`
  ctx.textBaseline = 'middle'
  ctx.fillText(text, 190, 68, 790)
  return toColorTexture(canvas, anisotropy)
}

/** Tulisan berjalan di papan pembatas saat gol. */
export function createGoalBoardTexture(team, anisotropy) {
  const [canvas, ctx] = createCanvas(1024, 128)
  ctx.fillStyle = team === TEAMS.A ? team.accent : '#2f5fc0'
  ctx.fillRect(0, 0, 1024, 128)
  ctx.fillStyle = team === TEAMS.A ? '#1b0d04' : '#ffffff'
  ctx.font = `700 100px ${FONT}`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  for (let i = 0; i < 4; i++) ctx.fillText('GOL!', 128 + i * 256, 70)
  const texture = toColorTexture(canvas, anisotropy)
  texture.wrapS = RepeatWrapping
  return texture
}

/** Papan skor arena. draw() dipanggil hanya saat skor atau waktu berubah. */
export function createScoreboard() {
  const [canvas, ctx] = createCanvas(512, 192)
  const texture = toColorTexture(canvas)
  ctx.scale(0.5, 0.5)
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'

  const draw = (score, seconds) => {
    ctx.fillStyle = '#080b0f'
    ctx.fillRect(0, 0, 1024, 384)
    ctx.fillStyle = TEAMS.A.accent
    ctx.fillRect(40, 40, 300, 12)
    ctx.fillStyle = TEAMS.B.accent
    ctx.fillRect(684, 40, 300, 12)

    ctx.fillStyle = '#eef2f6'
    ctx.font = `700 60px ${FONT}`
    ctx.fillText(TEAMS.A.name, 190, 100)
    ctx.fillText(TEAMS.B.name, 834, 100)
    ctx.font = `700 200px ${FONT}`
    ctx.fillText(String(score.A), 190, 250)
    ctx.fillText(String(score.B), 834, 250)
    ctx.fillStyle = '#ffc46b'
    ctx.font = `700 120px ${FONT}`
    ctx.fillText(formatClock(seconds), 512, 220)
    texture.needsUpdate = true
  }
  return { texture, draw }
}
