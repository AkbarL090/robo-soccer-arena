import { AdditiveBlending, Color, InstancedMesh, Matrix4, ShaderMaterial, SphereGeometry } from 'three'
import { BATTERY } from '../config/weapons'

const MAX = 10
const COLORS = { A: new Color('#ffa24d'), B: new Color('#7fb4ff') }
const matrix = new Matrix4()

const VERTEX = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vView;
  varying vec3 vTint;
  varying float vHeight;
  void main() {
    vec4 view = modelViewMatrix * instanceMatrix * vec4(position, 1.0);
    vNormal = normalMatrix * mat3(instanceMatrix) * normal;
    vView = -view.xyz;
    vTint = instanceColor;
    vHeight = position.y;
    gl_Position = projectionMatrix * view;
  }
`

const FRAGMENT = /* glsl */ `
  uniform float uTime;
  varying vec3 vNormal;
  varying vec3 vView;
  varying vec3 vTint;
  varying float vHeight;
  void main() {
    float rim = pow(1.0 - abs(dot(normalize(vNormal), normalize(vView))), 2.8);
    float scan = 0.5 + 0.5 * sin(vHeight * 22.0 - uTime * 9.0);
    gl_FragColor = vec4(vTint * (rim * 0.5 + scan * 0.018 * (1.0 - rim) + 0.004), 1.0);
    #include <colorspace_fragment>
  }
`

/** Gelembung perisai semua robot dalam satu draw call. */
export class ShieldRig {
  constructor() {
    const material = new ShaderMaterial({
      uniforms: { uTime: { value: 0 } },
      vertexShader: VERTEX,
      fragmentShader: FRAGMENT,
      transparent: true,
      blending: AdditiveBlending,
      depthWrite: false,
    })
    this.mesh = new InstancedMesh(new SphereGeometry(1, 24, 16), material, MAX)
    this.mesh.setColorAt(0, COLORS.A)
    this.mesh.frustumCulled = false
    this.mesh.renderOrder = 3
    this.mesh.count = 0
  }

  update({ robots, controlled }, time, hidesPlayer) {
    let count = 0
    for (const robot of robots) {
      if (robot.shield <= 0 || (hidesPlayer && robot === controlled)) continue
      // Berkedip menjelang habis.
      const fading = robot.shield < 0.5 && Math.sin(time * 40) > 0
      if (fading && robot.shield < BATTERY.rebootShield) continue
      matrix.makeScale(0.72, 0.98, 0.72).setPosition(robot.x, 0.82, robot.z)
      this.mesh.setMatrixAt(count, matrix)
      this.mesh.setColorAt(count, COLORS[robot.team])
      count++
    }
    this.mesh.count = count
    this.mesh.material.uniforms.uTime.value = time
    if (!count) return
    this.mesh.instanceMatrix.needsUpdate = true
    this.mesh.instanceColor.needsUpdate = true
  }
}
