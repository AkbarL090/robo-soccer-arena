import { BoxGeometry, Color, CylinderGeometry, Float32BufferAttribute, Mesh, MeshBasicMaterial, MeshLambertMaterial, TorusGeometry } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

const DARK = '#48515c'
const STEEL = '#c3cad1'
export const WEAPON_GLOW = { pulsa: '#7df0c4', dorong: '#ffb04d', magnet: '#c79bff' }

function piece(geometry, color, [x, y, z], rotation = [0, 0, 0]) {
  const part = geometry.index ? geometry.toNonIndexed() : geometry
  part.rotateX(rotation[0]).rotateY(rotation[1]).rotateZ(rotation[2]).translate(x, y, z)
  part.deleteAttribute('uv')
  const tint = new Color(color).toArray()
  const { count } = part.attributes.position
  part.setAttribute('color', new Float32BufferAttribute(Array.from({ length: count }, () => tint).flat(), 3))
  return part
}

const HALF_PI = Math.PI / 2
const barrel = (radius, length, color, at) => piece(new CylinderGeometry(radius, radius, length, 12), color, at, [HALF_PI, 0, 0])

// Laras menghadap +Z. Titik nol di tengah lengan bawah.
const BODIES = {
  pulsa: () => [
    piece(new BoxGeometry(0.1, 0.12, 0.26), DARK, [0, 0, 0.02]),
    barrel(0.022, 0.24, STEEL, [0.026, 0.015, 0.24]),
    barrel(0.022, 0.24, STEEL, [-0.026, 0.015, 0.24]),
    piece(new BoxGeometry(0.05, 0.09, 0.1), STEEL, [0, -0.09, 0.02]),
  ],
  dorong: () => [
    barrel(0.085, 0.3, DARK, [0, 0.01, 0.08]),
    barrel(0.1, 0.05, STEEL, [0, 0.01, 0.25]),
    barrel(0.1, 0.04, STEEL, [0, 0.01, -0.05]),
    piece(new BoxGeometry(0.04, 0.05, 0.22), STEEL, [0, 0.11, 0.08]),
  ],
  magnet: () => [
    piece(new BoxGeometry(0.1, 0.11, 0.24), DARK, [0, 0, 0]),
    piece(new TorusGeometry(0.075, 0.024, 8, 16, Math.PI), STEEL, [0, 0, 0.17], [HALF_PI, 0, 0]),
    barrel(0.02, 0.09, STEEL, [0.075, 0, 0.21]),
    barrel(0.02, 0.09, STEEL, [-0.075, 0, 0.21]),
  ],
}
const LIGHTS = {
  pulsa: () => [new BoxGeometry(0.104, 0.02, 0.16).translate(0, 0.035, 0.03)],
  dorong: () => [new CylinderGeometry(0.06, 0.06, 0.02, 14).rotateX(HALF_PI).translate(0, 0.01, 0.27)],
  magnet: () => [new BoxGeometry(0.045, 0.045, 0.03).translate(0.075, 0, 0.265), new BoxGeometry(0.045, 0.045, 0.03).translate(-0.075, 0, 0.265)],
}

const bodyMaterial = new MeshLambertMaterial({ vertexColors: true })
const cache = {}

function geometryFor(id) {
  cache[id] ??= { body: mergeGeometries(BODIES[id]()), light: mergeGeometries(LIGHTS[id]()) }
  return cache[id]
}

/** Senjata yang bisa diganti bentuknya tanpa membuat objek baru. */
export class WeaponModel {
  id = null

  constructor() {
    this.light = new Mesh(undefined, new MeshBasicMaterial())
    this.mesh = new Mesh(undefined, bodyMaterial)
    this.mesh.add(this.light)
    this.mesh.frustumCulled = this.light.frustumCulled = false
    this.show('pulsa')
  }

  show(id) {
    if (this.id === id) return
    this.id = id
    const { body, light } = geometryFor(id)
    this.mesh.geometry = body
    this.light.geometry = light
    this.light.material.color.set(WEAPON_GLOW[id])
  }
}
