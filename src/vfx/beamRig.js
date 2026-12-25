import { AdditiveBlending, Color, CylinderGeometry, DoubleSide, Mesh, ShaderMaterial } from 'three'
import { STADIUM } from '../config/stadium'
import { clamp } from '../match/math'

const LENGTH = 15
const ANCHORS = [
  [-11, -STADIUM.lampRowZ],
  [-4, STADIUM.lampRowZ],
  [4, -STADIUM.lampRowZ],
  [11, STADIUM.lampRowZ],
]
const COLORS = { A: new Color('#ff8436'), B: new Color('#7fa8ff') }

const VERTEX = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vView;
  varying float vReach;
  void main() {
    vec4 view = modelViewMatrix * vec4(position, 1.0);
    vNormal = normalMatrix * normal;
    vView = -view.xyz;
    vReach = clamp(-position.y / ${LENGTH.toFixed(1)}, 0.0, 1.0);
    gl_Position = projectionMatrix * view;
  }
`

const FRAGMENT = /* glsl */ `
  uniform vec3 uColor;
  uniform float uPower;
  varying vec3 vNormal;
  varying vec3 vView;
  varying float vReach;
  void main() {
    // Tepi kerucut memudar, dan cahaya menipis di dekat kamera.
    float edge = pow(abs(dot(normalize(vNormal), normalize(vView))), 2.2);
    float near = smoothstep(2.0, 9.0, length(vView));
    float fade = pow(1.0 - vReach, 1.6);
    gl_FragColor = vec4(uColor * edge * near * fade * uPower, 1.0);
    #include <colorspace_fragment>
  }
`

/** Empat kerucut cahaya dari rangka lampu. */
export class BeamRig {
  constructor() {
    const geometry = new CylinderGeometry(0.15, 1.7, LENGTH, 28, 1, true).translate(0, -LENGTH / 2, 0)
    this.material = new ShaderMaterial({
      uniforms: { uColor: { value: new Color() }, uPower: { value: 0 } },
      vertexShader: VERTEX,
      fragmentShader: FRAGMENT,
      transparent: true,
      blending: AdditiveBlending,
      depthWrite: false,
      side: DoubleSide,
    })
    this.beams = ANCHORS.map(([x, z]) => {
      const beam = new Mesh(geometry, this.material)
      beam.position.set(x, STADIUM.lampHeight, z)
      beam.renderOrder = 2
      return beam
    })
  }

  update({ celebration, time }) {
    const { uColor, uPower } = this.material.uniforms
    uColor.value.copy(COLORS[celebration.team])
    uPower.value = clamp(celebration.time, 0, 1) * 0.4
    this.beams.forEach((beam, index) => {
      beam.rotation.x = Math.sin(time * 1.9 + index * 1.7) * 0.55
      beam.rotation.z = Math.cos(time * 1.5 + index * 2.3) * 0.6
    })
  }
}
