import {
  AdditiveBlending, BoxGeometry, BufferAttribute, CircleGeometry, Color, CylinderGeometry, DoubleSide, Group, Mesh, MeshBasicMaterial,
  MeshStandardMaterial, MeshLambertMaterial,
} from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { RARITIES } from '../config/cosmetics'
import { GACHA_SCENE } from '../config/gachaScene'
import { clamp } from '../match/math'

const { x: CHEST_X, turn, width: W, depth: D, height: H, lid: L } = GACHA_SCENE.chest
const STEEL = '#39434e'
const DARK = '#1b2026'
const TRIM = '#c5ccd3'
const ORANGE = '#f26a1b'
const YELLOW = '#f3b417'

const RARITY_COLORS = Object.values(RARITIES).map(({ color }) => new Color(color))

function paint(geometry, color, [x, y, z], rotation = [0, 0, 0]) {
  const part = geometry.index ? geometry.toNonIndexed() : geometry
  part.rotateX(rotation[0]).rotateY(rotation[1]).rotateZ(rotation[2]).translate(x, y, z)
  part.deleteAttribute('uv')
  const { r, g, b } = new Color(color)
  const colors = new Float32Array(part.attributes.position.count * 3)
  for (let i = 0; i < colors.length; i += 3) colors.set([r, g, b], i)
  part.setAttribute('color', new BufferAttribute(colors, 3))
  return part
}

const plate = (size, color, at, radius = 0.03) => paint(new RoundedBoxGeometry(...size, 2, radius), color, at)
const box = (size, color, at, rotation) => paint(new BoxGeometry(...size), color, at, rotation)
const bolt = (at) => paint(new CylinderGeometry(0.022, 0.022, 0.02, 6), DARK, at, [Math.PI / 2, 0, 0])

/** Peti baja: dinding dalam terpisah supaya cahaya terlihat keluar dari rongganya. */
function createBody() {
  const wall = 0.06
  const parts = [
    plate([W, H, wall], STEEL, [0, H / 2, D / 2 - wall / 2], 0.02),
    plate([W, H, wall], STEEL, [0, H / 2, -D / 2 + wall / 2], 0.02),
    plate([wall, H, D], STEEL, [W / 2 - wall / 2, H / 2, 0], 0.02),
    plate([wall, H, D], STEEL, [-W / 2 + wall / 2, H / 2, 0], 0.02),
    box([W - 0.04, 0.05, D - 0.04], DARK, [0, 0.03, 0]),
    // Sasaran bola di sisi depan.
    paint(new CylinderGeometry(0.17, 0.17, 0.02, 6), DARK, [0, H * 0.52, D / 2 + 0.008], [Math.PI / 2, 0, 0]),
    paint(new CylinderGeometry(0.13, 0.13, 0.03, 6), ORANGE, [0, H * 0.52, D / 2 + 0.012], [Math.PI / 2, 0, 0]),
    paint(new CylinderGeometry(0.06, 0.06, 0.04, 6), '#f2f4f5', [0, H * 0.52, D / 2 + 0.016], [Math.PI / 2, 0, 0]),
  ]
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      parts.push(plate([0.13, H + 0.03, 0.13], TRIM, [sx * (W / 2 - 0.045), H / 2, sz * (D / 2 - 0.045)], 0.02))
      for (const y of [0.1, H - 0.1]) parts.push(bolt([sx * (W / 2 - 0.045), y, sz * (D / 2 + 0.024)]))
    }
    // Pita bahaya di kiri dan kanan sasaran.
    for (let i = 0; i < 3; i++) parts.push(box([0.035, 0.13, 0.012], YELLOW, [sx * (0.235 + i * 0.05), 0.12, D / 2 + 0.004], [0, 0, 0.5]))
  }
  return mergeGeometries(parts)
}

/** Titik nol tutup ada di engsel belakang. */
function createLid() {
  const z = D / 2
  const parts = [
    plate([W + 0.04, L, D + 0.04], STEEL, [0, L / 2, z], 0.05),
    plate([W + 0.07, 0.05, D + 0.07], TRIM, [0, 0.03, z], 0.015),
    plate([0.2, L + 0.03, D + 0.075], ORANGE, [0, L / 2 + 0.004, z], 0.03),
    plate([0.13, 0.13, 0.05], TRIM, [0, 0.03, D + 0.05], 0.02),
  ]
  for (const sx of [-1, 1]) parts.push(plate([0.09, L + 0.02, D + 0.07], TRIM, [sx * (W / 2 - 0.03), L / 2, z], 0.03))
  return mergeGeometries(parts)
}

/** Cahaya yang memudar menuju ujungnya lewat warna vertex. */
function fade(geometry, strengthOf) {
  const { position } = geometry.attributes
  const colors = new Float32Array(position.count * 3)
  for (let i = 0; i < position.count; i++) colors.fill(strengthOf(position, i), i * 3, i * 3 + 3)
  geometry.setAttribute('color', new BufferAttribute(colors, 3))
  return geometry
}

const glowMaterial = () =>
  new MeshBasicMaterial({ vertexColors: true, transparent: true, blending: AdditiveBlending, depthWrite: false, side: DoubleSide, toneMapped: false })

/** Sinar melingkar di belakang hadiah: segitiga terang dan kosong bergantian. */
function createSunburst() {
  const geometry = new CircleGeometry(1.25, 28).toNonIndexed()
  return fade(geometry, (position, i) => {
    const isRay = Math.floor(i / 3) % 2 === 0
    const isCenter = Math.hypot(position.getX(i), position.getY(i)) < 0.01
    return isRay && isCenter ? 0.9 : 0
  })
}

export class ChestModel {
  group = new Group()
  body = new Group()
  hinge = new Group()

  constructor({ reflections, castShadow }) {
    const material = reflections
      ? new MeshStandardMaterial({ vertexColors: true, roughness: 0.38, metalness: 0.45 })
      : new MeshLambertMaterial({ vertexColors: true })
    const shell = new Mesh(createBody(), material)
    const lid = new Mesh(createLid(), material)
    shell.castShadow = lid.castShadow = castShadow
    this.hinge.position.set(0, H, -D / 2)
    this.hinge.add(lid)

    this.core = new Mesh(new BoxGeometry(W - 0.14, 0.02, D - 0.14), new MeshBasicMaterial({ toneMapped: false }))
    this.core.position.y = H - 0.09
    const beam = new CylinderGeometry(0.75, 0.36, 2.1, 24, 1, true).translate(0, 1.05, 0)
    this.beam = new Mesh(fade(beam, (position, i) => (position.getY(i) < 1 ? 0.55 : 0)), glowMaterial())
    this.beam.position.y = H - 0.05
    this.beam.renderOrder = 3
    this.burst = new Mesh(createSunburst(), glowMaterial())
    this.burst.renderOrder = 2

    this.body.add(shell, this.hinge, this.core, this.beam)
    this.group.add(this.body)
    this.group.position.set(CHEST_X, 0, GACHA_SCENE.z)
    this.body.rotation.y = turn
    this.material = material
  }

  update({ lid, hop, tilt, squash, glow, rank }, time, camera) {
    const color = RARITY_COLORS[rank]
    this.body.position.y = hop
    this.body.rotation.z = tilt
    this.body.scale.set(1 + squash * 0.5, 1 - squash, 1 + squash * 0.5)
    // Saat berguncang, tutup terangkat sedikit sehingga cahayanya bocor.
    this.hinge.rotation.x = -lid * 1.95 - hop * 3.4
    this.core.material.color.copy(color).multiplyScalar(0.5 + glow * 2.2)
    this.beam.material.color.copy(color).multiplyScalar(lid * (0.13 + rank * 0.03))
    this.beam.visible = lid > 0.01
    const shine = Math.max(clamp(lid, 0, 1), hop * 4)
    this.burst.visible = shine > 0.02
    if (!this.burst.visible) return
    this.burst.material.color.copy(color).multiplyScalar(shine * (0.1 + rank * 0.07))
    this.burst.quaternion.copy(camera.quaternion)
    this.burst.rotateZ(time * 0.35)
    this.burst.scale.setScalar(0.85 + rank * 0.12)
  }

  dispose() {
    this.group.traverse((item) => {
      item.geometry?.dispose()
      item.material?.dispose()
    })
  }
}
