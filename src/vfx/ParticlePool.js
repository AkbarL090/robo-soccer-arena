import { InstancedBufferAttribute, InstancedBufferGeometry, PlaneGeometry } from 'three'

const LAYOUT = { origin: 3, velocity: 3, tint: 4, timing: 4, forces: 2 }

/**
 * Partikel yang geraknya dihitung GPU. CPU hanya menulis data saat partikel lahir,
 * jadi biayanya tidak bergantung pada lama partikel hidup.
 */
export class ParticlePool {
  next = 0
  time = 0

  constructor(capacity) {
    this.capacity = capacity
    const quad = new PlaneGeometry(1, 1)
    this.geometry = new InstancedBufferGeometry()
    this.geometry.index = quad.index
    this.geometry.setAttribute('position', quad.attributes.position)
    this.geometry.instanceCount = capacity
    this.attributes = {}
    for (const [name, size] of Object.entries(LAYOUT)) {
      const attribute = new InstancedBufferAttribute(new Float32Array(capacity * size), size)
      this.attributes[name] = attribute
      this.geometry.setAttribute(name, attribute)
    }
    this.clear()
  }

  clear() {
    this.attributes.timing.array.fill(0)
    this.attributes.timing.needsUpdate = true
  }

  /** color: [r, g, b] linear, boleh lebih dari 1. glow 1 = menyala, 0 = menutupi. */
  emit({ x, y, z, vx = 0, vy = 0, vz = 0, color, glow = 0, life, size, gravity = 0, drag = 0.001, delay = 0 }) {
    const i = this.next
    this.next = (i + 1) % this.capacity
    const { origin, velocity, tint, timing, forces } = this.attributes
    origin.setXYZ(i, x, y, z)
    velocity.setXYZ(i, vx, vy, vz)
    tint.setXYZW(i, color[0], color[1], color[2], glow)
    timing.setXYZW(i, this.time + delay, life, size, Math.random())
    forces.setXY(i, gravity, drag)
    for (const name in this.attributes) this.attributes[name].needsUpdate = true
  }
}
