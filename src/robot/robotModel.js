import {
  Bone,
  BoxGeometry,
  BufferAttribute,
  Color,
  ConeGeometry,
  CylinderGeometry,
  Group,
  MeshLambertMaterial,
  MeshStandardMaterial,
  Skeleton,
  SkinnedMesh,
  SphereGeometry,
} from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'
import { DEFAULT_SKIN } from '../config/cosmetics'
import { TEAMS } from '../config/teams'
import { SKIN_LOOKS } from './skins'
import { WeaponModel } from './weaponModel'

// Titik putar setiap sendi dalam meter, saat robot berdiri menghadap +Z. Kiri robot = +X.
const JOINTS = {
  root: { parent: null, at: [0, 0.8, 0] },
  chest: { parent: 'root', at: [0, 0.88, 0] },
  head: { parent: 'chest', at: [0, 1.24, 0] },
  armL: { parent: 'chest', at: [0.25, 1.15, 0] },
  forearmL: { parent: 'armL', at: [0.27, 0.93, 0] },
  armR: { parent: 'chest', at: [-0.25, 1.15, 0] },
  forearmR: { parent: 'armR', at: [-0.27, 0.93, 0] },
  thighL: { parent: 'root', at: [0.11, 0.75, 0] },
  shinL: { parent: 'thighL', at: [0.11, 0.41, 0] },
  footL: { parent: 'shinL', at: [0.11, 0.08, 0] },
  thighR: { parent: 'root', at: [-0.11, 0.75, 0] },
  shinR: { parent: 'thighR', at: [-0.11, 0.41, 0] },
  footR: { parent: 'shinR', at: [-0.11, 0.08, 0] },
}
const JOINT_NAMES = Object.keys(JOINTS)
export const LEG = { thigh: 0.34, shin: 0.33 }

// Permukaan plastik keras. Skin boleh menggantinya, misalnya menjadi logam.
const MATTE = { roughness: 0.42, metalness: 0.18 }
const VISOR_GLOW = { A: [2.6, 0.95, 0.22], B: [0.75, 1.6, 2.7] }

// Ruas yang menyala untuk angka 1, 2, 3 pada tampilan tujuh ruas.
const SEGMENTS = {
  1: ['tr', 'br'],
  2: ['t', 'tr', 'm', 'bl', 'b'],
  3: ['t', 'tr', 'm', 'br', 'b'],
  4: ['tl', 'tr', 'm', 'br'],
  5: ['t', 'tl', 'm', 'br', 'b'],
}
const SEGMENT_SHAPES = {
  t: [0, 1, 1, 0], m: [0, 0, 1, 0], b: [0, -1, 1, 0],
  tr: [1, 0.5, 0, 1], br: [1, -0.5, 0, 1], bl: [-1, -0.5, 0, 1], tl: [-1, 0.5, 0, 1],
}

// Pelat membulat mahal dibuat, padahal ukurannya berulang. Cukup dibuat sekali lalu disalin.
const plates = new Map()
function roundedPlate(size, radius) {
  const key = `${size}/${radius}`
  if (!plates.has(key)) {
    const box = new RoundedBoxGeometry(...size, 2, radius)
    box.deleteAttribute('uv')
    plates.set(key, mergeVertices(box))
  }
  return plates.get(key).clone()
}

const color = new Color()

class RobotBuilder {
  parts = []

  /** tint: warna hex, atau [r, g, b] linear yang boleh lebih dari 1 supaya menyala. */
  add(part, joint, tint, [x, y, z], rotation = [0, 0, 0]) {
    part.rotateX(rotation[0]).rotateY(rotation[1]).rotateZ(rotation[2]).translate(x, y, z)
    part.deleteAttribute('uv')
    const { count } = part.attributes.position
    const [red, green, blue] = Array.isArray(tint) ? tint : color.set(tint).toArray()
    const bone = JOINT_NAMES.indexOf(joint)
    const colors = new Float32Array(count * 3)
    const bones = new Uint16Array(count * 4)
    const weights = new Float32Array(count * 4)
    for (let i = 0; i < count; i++) {
      colors[i * 3] = red
      colors[i * 3 + 1] = green
      colors[i * 3 + 2] = blue
      bones[i * 4] = bone
      weights[i * 4] = 1
    }
    part.setAttribute('color', new BufferAttribute(colors, 3))
    part.setAttribute('skinIndex', new BufferAttribute(bones, 4))
    part.setAttribute('skinWeight', new BufferAttribute(weights, 4))
    this.parts.push(part)
  }

  shell(joint, tint, size, at, radius = 0.03, rotation) {
    this.add(roundedPlate(size, radius), joint, tint, at, rotation)
  }

  block(joint, color, size, at, rotation) {
    this.add(new BoxGeometry(...size), joint, color, at, rotation)
  }

  /** Aktuator: silinder melintang pada sumbu X. */
  actuator(joint, color, radius, length, at) {
    this.add(new CylinderGeometry(radius, radius, length, 14), joint, color, at, [0, 0, Math.PI / 2])
  }

  /** Kerucut dengan ujung di atas, sebelum diputar. */
  cone(joint, color, radius, length, at, rotation, sides = 10) {
    this.add(new ConeGeometry(radius, length, sides), joint, color, at, rotation)
  }

  /** Bola yang bisa dipipihkan, untuk motif dan lampu. */
  dot(joint, color, [width, height, depth], at, rotation) {
    this.add(new SphereGeometry(0.5, 12, 8).scale(width, height, depth), joint, color, at, rotation)
  }

  strut(joint, color, top, bottom, length, at, rotation) {
    this.add(new CylinderGeometry(top, bottom, length, 10), joint, color, at, rotation)
  }

  build() {
    const merged = mergeGeometries(this.parts)
    this.parts.forEach((part) => part.dispose())
    return merged
  }
}

/**
 * Skin hanya mengganti warna pelat dan sendi, lalu menambah hiasan. Bahu, sabuk, lutut, dan visor
 * selalu sewarna tim, supaya kawan dan lawan tetap mudah dibedakan.
 */
function createRobotGeometry(teamId, number, skin) {
  const { primary, accent, joint } = TEAMS[teamId]
  const { tones = [teamId === 'B' ? '#1d3a72' : primary], dark = joint, decorate } = SKIN_LOOKS[skin]
  const b = new RobotBuilder()
  let part = 0
  const plate = () => tones[(part++ * 5) % tones.length]

  // Panggul dan perut
  b.shell('root', dark, [0.27, 0.12, 0.17], [0, 0.8, 0], 0.035)
  b.shell('root', accent, [0.12, 0.09, 0.19], [0, 0.79, 0], 0.02)
  b.strut('chest', dark, 0.09, 0.075, 0.12, [0, 0.9, 0])

  // Dada dengan pelat depan dan unit baterai di punggung
  b.shell('chest', plate(), [0.36, 0.25, 0.21], [0, 1.07, 0], 0.05)
  b.shell('chest', plate(), [0.28, 0.09, 0.18], [0, 0.95, 0.005], 0.03)
  b.shell('chest', accent, [0.15, 0.11, 0.03], [0, 1.1, 0.1], 0.012)
  b.block('chest', dark, [0.2, 0.012, 0.02], [0, 1.015, 0.1])
  b.shell('chest', dark, [0.25, 0.23, 0.07], [0, 1.08, -0.125], 0.02)
  for (const segment of SEGMENTS[number]) {
    const [sx, sy, horizontal, vertical] = SEGMENT_SHAPES[segment]
    const size = [horizontal ? 0.085 : 0.02, vertical ? 0.075 : 0.02, 0.012]
    b.block('chest', teamId === 'A' ? accent : '#e9eef4', size, [-sx * 0.045, 1.08 + sy * 0.08, -0.164])
  }

  // Leher dan kepala: visor lebar, sensor samping, sirip antena
  b.strut('head', dark, 0.045, 0.055, 0.08, [0, 1.25, 0])
  b.shell('head', plate(), [0.21, 0.17, 0.2], [0, 1.36, 0], 0.055)
  b.shell('head', dark, [0.185, 0.085, 0.05], [0, 1.365, 0.085], 0.022)
  b.shell('head', VISOR_GLOW[teamId], [0.14, 0.03, 0.02], [0, 1.37, 0.106], 0.008)
  b.actuator('head', accent, 0.035, 0.235, [0, 1.36, -0.01])
  b.block('head', accent, [0.02, 0.05, 0.11], [0, 1.455, -0.02])

  for (const [side, s] of [['L', 1], ['R', -1]]) {
    // Bahu, lengan, dan siku
    b.actuator(`arm${side}`, dark, 0.062, 0.12, [s * 0.235, 1.15, 0])
    b.shell(`arm${side}`, accent, [0.1, 0.11, 0.14], [s * 0.285, 1.165, 0], 0.035)
    b.shell(`arm${side}`, plate(), [0.075, 0.16, 0.085], [s * 0.27, 1.035, 0], 0.025)
    b.actuator(`forearm${side}`, dark, 0.042, 0.1, [s * 0.27, 0.93, 0])
    b.shell(`forearm${side}`, plate(), [0.08, 0.17, 0.09], [s * 0.27, 0.83, 0], 0.03)
    b.shell(`forearm${side}`, dark, [0.055, 0.08, 0.07], [s * 0.27, 0.715, 0.005], 0.02)

    // Pinggul, paha, lutut
    b.actuator(`thigh${side}`, dark, 0.062, 0.11, [s * 0.125, 0.75, 0])
    b.shell(`thigh${side}`, plate(), [0.115, 0.24, 0.135], [s * 0.115, 0.6, 0.005], 0.035)
    b.shell(`thigh${side}`, accent, [0.02, 0.14, 0.075], [s * 0.172, 0.6, 0], 0.008)
    b.actuator(`shin${side}`, dark, 0.055, 0.125, [s * 0.11, 0.41, 0])
    b.shell(`shin${side}`, accent, [0.09, 0.08, 0.03], [s * 0.11, 0.42, 0.058], 0.012)
    b.shell(`shin${side}`, plate(), [0.1, 0.23, 0.115], [s * 0.11, 0.255, 0.008], 0.032)
    b.strut(`shin${side}`, dark, 0.016, 0.016, 0.2, [s * 0.11, 0.23, -0.066])

    // Pergelangan dan telapak kaki
    b.actuator(`foot${side}`, dark, 0.04, 0.1, [s * 0.11, 0.085, 0])
    b.shell(`foot${side}`, plate(), [0.12, 0.06, 0.25], [s * 0.11, 0.045, 0.04], 0.022)
    b.shell(`foot${side}`, accent, [0.122, 0.035, 0.06], [s * 0.11, 0.04, 0.145], 0.015)
    b.block(`foot${side}`, dark, [0.115, 0.02, 0.24], [s * 0.11, 0.011, 0.04])
  }
  decorate?.(b, { accent, glow: VISOR_GLOW[teamId], team: teamId })
  return b.build()
}

function createBones() {
  const bones = {}
  for (const name of JOINT_NAMES) {
    const { parent, at } = JOINTS[name]
    const bone = new Bone()
    const origin = parent ? JOINTS[parent].at : [0, 0, 0]
    bone.position.set(at[0] - origin[0], at[1] - origin[1], at[2] - origin[2])
    if (parent) bones[parent].add(bone)
    else bone.rotation.order = 'YXZ'
    bones[name] = bone
  }
  return bones
}

/** Satu robot = satu SkinnedMesh, jadi hanya satu draw call. */
export function createRobotModel({ team, number, reflections, castShadow }) {
  const material = reflections
    ? new MeshStandardMaterial({ vertexColors: true, ...MATTE })
    : new MeshLambertMaterial({ vertexColors: true })
  const mesh = new SkinnedMesh(createRobotGeometry(team, number, DEFAULT_SKIN), material)
  mesh.frustumCulled = false
  mesh.castShadow = castShadow

  const bones = createBones()
  mesh.add(bones.root)
  mesh.updateMatrixWorld(true)
  mesh.bind(new Skeleton(JOINT_NAMES.map((name) => bones[name])))

  // Digenggam tangan kanan, popornya di atas lengan bawah. Laras mengikuti arah lengan bawah.
  const weapon = new WeaponModel()
  weapon.mesh.position.set(-0.02, -0.16, 0.05)
  weapon.mesh.rotation.x = Math.PI / 2
  bones.forearmR.add(weapon.mesh)

  const group = new Group()
  group.add(mesh)

  let worn = DEFAULT_SKIN
  const wear = (skin = DEFAULT_SKIN) => {
    if (skin === worn) return
    worn = skin
    mesh.geometry.dispose()
    mesh.geometry = createRobotGeometry(team, number, skin)
    if (reflections) Object.assign(material, MATTE, SKIN_LOOKS[skin].surface)
  }
  const dispose = () => {
    mesh.geometry.dispose()
    material.dispose()
  }
  return { group, bones, weapon, wear, dispose, rootHeight: JOINTS.root.at[1] }
}
