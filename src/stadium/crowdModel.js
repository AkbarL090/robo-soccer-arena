import { BoxGeometry, Color, Euler, Float32BufferAttribute, InstancedBufferAttribute, InstancedMesh, Matrix4, Quaternion, ShaderMaterial, Vector3 } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { irradianceAt } from './staticBatch'
import { createStandsLayout } from './standsLayout'

const PART = { body: 0, skin: 1, arm: 2, dark: 3 }
const SHOULDER = 0.86
const SHIRTS = {
  A: ['#f26a1b', '#f26a1b', '#eceff1', '#d4540d', '#2a2d31'],
  B: ['#1f3f80', '#1f3f80', '#b4bcc6', '#16305f', '#e4e9ee'],
}
const SKINS = ['#e0b38f', '#c98f66', '#9b6440', '#6f452b', '#edc8a8']

// Terang tiap sisi kotak, supaya bentuk terbaca tanpa lampu. Urutan: +x, -x, +y, -y, +z, -z
const FACE_SHADE = [0.72, 0.72, 1.1, 0.4, 0.55, 0.92]

function part(kind, [width, height, depth], [x, y, z]) {
  const box = new BoxGeometry(width, height, depth)
  const shade = []
  for (let i = 0; i < box.attributes.position.count; i++) shade.push(FACE_SHADE[Math.floor(i / 4)], PART[kind])
  box.translate(x, y, z)
  box.setAttribute('look', new Float32BufferAttribute(shade, 2))
  box.deleteAttribute('uv')
  box.deleteAttribute('normal')
  return box
}

/** Penonton duduk menghadap -Z. Tangannya bisa berputar di bahu. */
function createPersonGeometry() {
  return mergeGeometries([
    part('body', [0.34, 0.46, 0.2], [0, 0.66, 0.06]),
    part('skin', [0.18, 0.21, 0.19], [0, 1.01, 0.04]),
    part('dark', [0.2, 0.07, 0.2], [0, 1.13, 0.06]),
    part('dark', [0.32, 0.12, 0.34], [0, 0.46, -0.14]),
    part('arm', [0.085, 0.42, 0.095], [0.215, 0.67, 0.02]),
    part('arm', [0.085, 0.42, 0.095], [-0.215, 0.67, 0.02]),
  ])
}

const VERTEX = /* glsl */ `
  uniform float uTime;
  uniform float uExcite;
  attribute vec2 look;
  attribute vec3 shirt;
  attribute vec3 skin;
  attribute vec2 mood; // fase, semangat
  varying vec3 vColor;

  void main() {
    vec3 p = position;
    float energy = clamp(uExcite * (0.55 + mood.y * 0.75), 0.0, 1.0);
    float standing = smoothstep(0.42, 0.75, energy);
    float beat = uTime * (6.0 + mood.y * 2.5) + mood.x;

    if (look.y > 1.5 && look.y < 2.5) {
      float raised = standing * (2.55 + 0.35 * sin(beat * 1.7)) + (1.0 - standing) * energy * 0.9;
      float c = cos(raised);
      float s = sin(raised);
      vec2 arm = vec2(p.y - ${SHOULDER.toFixed(2)}, p.z - 0.02);
      p.y = ${SHOULDER.toFixed(2)} + arm.x * c + arm.y * s;
      p.z = 0.02 + arm.x * s + arm.y * c;
    }
    float sway = sin(uTime * (0.7 + mood.y * 0.6) + mood.x);
    p.x += sway * 0.035 * p.y;
    p.y += standing * (0.12 + abs(sin(beat)) * 0.2) + energy * 0.03 * sin(beat);

    vec3 base = look.y < 0.5 || (look.y > 1.5 && look.y < 2.5) ? shirt : (look.y < 1.5 ? skin : shirt * 0.12 + 0.012);
    vColor = base * look.x;
    gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(p, 1.0);
  }
`

const FRAGMENT = /* glsl */ `
  varying vec3 vColor;
  void main() {
    gl_FragColor = vec4(vColor, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`

const createMaterial = () =>
  new ShaderMaterial({ uniforms: { uTime: { value: 0 }, uExcite: { value: 0 } }, vertexShader: VERTEX, fragmentShader: FRAGMENT })

// Acak berbasis indeks, supaya penonton yang sama muncul setiap kali.
const scatter = (index, salt) => {
  const value = Math.sin(index * 127.1 + salt * 311.7) * 43758.5453
  return value - Math.floor(value)
}

/** Satu mesh per sisi tribun dan per tim, supaya bagian di luar layar tidak digambar. */
export function createCrowd(density, light) {
  const blocks = new Map()
  createStandsLayout().seats.forEach((seat, index) => {
    if (scatter(index, 1) > density) return
    const team = seat.position[0] < 0 ? 'A' : 'B'
    const key = `${team}${Math.round(seat.rotation[1] * 2)}`
    if (!blocks.has(key)) blocks.set(key, { team, people: [] })
    blocks.get(key).people.push({ seat, index })
  })

  const geometry = createPersonGeometry()
  const materials = { A: createMaterial(), B: createMaterial() }
  const meshes = [...blocks.values()].map(({ team, people }) => createBlock(geometry.clone(), materials[team], team, people, light))
  geometry.dispose()
  return {
    meshes,
    update({ time, crowd }) {
      for (const team of ['A', 'B']) {
        materials[team].uniforms.uTime.value = time
        materials[team].uniforms.uExcite.value = crowd[team]
      }
    },
  }
}

function createBlock(geometry, material, team, people, bakeLight) {
  const shirt = new Float32Array(people.length * 3)
  const skin = new Float32Array(people.length * 3)
  const mood = new Float32Array(people.length * 2)
  const mesh = new InstancedMesh(geometry, material, people.length)

  const matrix = new Matrix4()
  const position = new Vector3()
  const rotation = new Quaternion()
  const euler = new Euler()
  const scale = new Vector3()
  const up = new Vector3(0, 1, 0)
  const light = new Color()
  const color = new Color()
  people.forEach(({ seat, index }, i) => {
    position.set(...seat.position)
    irradianceAt(position, up, bakeLight, light).multiplyScalar(0.85 / Math.PI)
    rotation.setFromEuler(euler.set(0, seat.rotation[1] + (scatter(index, 5) - 0.5) * 0.3, 0))
    const size = 0.92 + scatter(index, 6) * 0.16
    mesh.setMatrixAt(i, matrix.compose(position, rotation, scale.setScalar(size)))
    color.set(SHIRTS[team][Math.floor(scatter(index, 2) * SHIRTS[team].length)]).multiply(light).toArray(shirt, i * 3)
    color.set(SKINS[Math.floor(scatter(index, 3) * SKINS.length)]).multiply(light).toArray(skin, i * 3)
    mood[i * 2] = scatter(index, 4) * Math.PI * 2
    mood[i * 2 + 1] = scatter(index, 7)
  })
  geometry.setAttribute('shirt', new InstancedBufferAttribute(shirt, 3))
  geometry.setAttribute('skin', new InstancedBufferAttribute(skin, 3))
  geometry.setAttribute('mood', new InstancedBufferAttribute(mood, 2))
  mesh.computeBoundingSphere()
  return mesh
}
