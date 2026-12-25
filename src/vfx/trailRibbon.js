import { AdditiveBlending, BufferAttribute, BufferGeometry, Color, DoubleSide, Mesh, MeshBasicMaterial, Vector3 } from 'three'
import { BALL } from '../config/ball'

const POINTS = 22
const TINTS = { A: new Color('#ff7a26').multiplyScalar(1.5), B: new Color('#6fa3ff').multiplyScalar(1.5) }

const direction = new Vector3()
const toCamera = new Vector3()
const across = new Vector3()

/** Pita cahaya di belakang bola yang melaju kencang, selalu menghadap kamera. */
export class TrailRibbon {
  history = Array.from({ length: POINTS }, () => new Vector3())
  primed = false
  tint = null

  constructor() {
    const geometry = new BufferGeometry()
    this.positions = new BufferAttribute(new Float32Array(POINTS * 6), 3)
    this.colors = new BufferAttribute(new Float32Array(POINTS * 6), 3)
    geometry.setAttribute('position', this.positions)
    geometry.setAttribute('color', this.colors)
    const index = []
    for (let i = 0; i < POINTS - 1; i++) index.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2)
    geometry.setIndex(index)
    const material = new MeshBasicMaterial({
      vertexColors: true, transparent: true, blending: AdditiveBlending, depthWrite: false, side: DoubleSide,
    })
    this.mesh = new Mesh(geometry, material)
    this.mesh.frustumCulled = false
    this.mesh.renderOrder = 2
  }

  /** Skin bola tertentu membawa warna jejaknya sendiri. */
  setTint(hex) {
    this.tint = hex ? new Color(hex).multiplyScalar(1.7) : null
  }

  update(ball, camera, { heat, team }, moving) {
    this.mesh.visible = heat > 0.02
    const { history } = this
    const jumped = history[0].distanceToSquared(ball) > 9
    if (!this.mesh.visible || !this.primed || jumped) {
      history.forEach((point) => point.copy(ball))
      this.primed = true
      return
    }
    if (moving) {
      history.unshift(history.pop())
      history[0].copy(ball)
    }
    for (let i = 0; i < POINTS; i++) {
      const point = history[i]
      direction.subVectors(history[Math.max(0, i - 1)], history[Math.min(POINTS - 1, i + 1)])
      across.crossVectors(direction, toCamera.subVectors(camera.position, point)).normalize()
      const fade = 1 - i / (POINTS - 1)
      const width = BALL.radius * 0.85 * fade
      const tint = this.tint ?? TINTS[team]
      const glow = fade * fade * heat * 0.7
      for (const side of [0, 1]) {
        const sign = side ? 1 : -1
        this.positions.setXYZ(i * 2 + side, point.x + across.x * width * sign, point.y + across.y * width * sign, point.z + across.z * width * sign)
        this.colors.setXYZ(i * 2 + side, tint.r * glow, tint.g * glow, tint.b * glow)
      }
    }
    this.positions.needsUpdate = true
    this.colors.needsUpdate = true
  }
}
