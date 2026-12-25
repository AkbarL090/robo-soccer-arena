import { InstancedBufferAttribute, InstancedBufferGeometry, Mesh, PlaneGeometry, ShaderMaterial } from 'three'
import { BATTERY } from '../config/weapons'

const MAX = 10

const VERTEX = /* glsl */ `
  attribute vec3 place;
  attribute vec2 state; // isi 0-1, tim
  varying vec2 vUv;
  varying vec2 vState;
  void main() {
    vUv = uv;
    vState = state;
    vec4 view = viewMatrix * vec4(place, 1.0);
    // Ukuran di layar tidak menyusut penuh saat jauh, supaya tetap terbaca.
    float size = 0.55 + clamp(-view.z, 0.0, 30.0) * 0.022;
    view.xy += position.xy * vec2(size, size * 0.12);
    gl_Position = projectionMatrix * view;
  }
`

const FRAGMENT = /* glsl */ `
  varying vec2 vUv;
  varying vec2 vState;
  void main() {
    vec3 fill = vState.y < 0.5 ? vec3(1.0, 0.48, 0.16) : vec3(0.42, 0.66, 1.0);
    if (vState.x < 0.3) fill = vec3(0.95, 0.24, 0.18);
    bool frame = vUv.x < 0.02 || vUv.x > 0.98 || vUv.y < 0.16 || vUv.y > 0.84;
    vec3 color = frame ? vec3(0.03) : (vUv.x < 0.02 + vState.x * 0.96 ? fill : vec3(0.16));
    gl_FragColor = vec4(color, 0.92);
    #include <colorspace_fragment>
  }
`

/** Bar baterai di atas kepala robot, selalu menghadap kamera. */
export class BatteryBarRig {
  constructor() {
    const plane = new PlaneGeometry(1, 1)
    const geometry = new InstancedBufferGeometry()
    geometry.index = plane.index
    geometry.setAttribute('position', plane.attributes.position)
    geometry.setAttribute('uv', plane.attributes.uv)
    this.place = new InstancedBufferAttribute(new Float32Array(MAX * 3), 3)
    this.state = new InstancedBufferAttribute(new Float32Array(MAX * 2), 2)
    geometry.setAttribute('place', this.place)
    geometry.setAttribute('state', this.state)
    geometry.instanceCount = 0
    const material = new ShaderMaterial({ vertexShader: VERTEX, fragmentShader: FRAGMENT, transparent: true, depthWrite: false })
    this.mesh = new Mesh(geometry, material)
    this.mesh.frustumCulled = false
    this.mesh.renderOrder = 4
  }

  update({ robots, controlled, hasWeapons }, isHidden) {
    let count = 0
    if (hasWeapons && !isHidden) {
      for (const robot of robots) {
        if (robot === controlled || robot.offline > 0) continue
        this.place.setXYZ(count, robot.x, 1.82, robot.z)
        this.state.setXY(count, robot.battery / BATTERY.max, robot.team === 'A' ? 0 : 1)
        count++
      }
    }
    this.mesh.geometry.instanceCount = count
    this.place.needsUpdate = this.state.needsUpdate = true
  }
}
