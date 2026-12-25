import { useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import { CustomBlending, DoubleSide, OneFactor, OneMinusSrcAlphaFactor, ShaderMaterial } from 'three'
import { game } from '../match/game'

const MOTION = /* glsl */ `
  uniform float uTime;
  attribute vec3 origin;
  attribute vec3 velocity;
  attribute vec4 tint;
  attribute vec4 timing; // lahir, umur, ukuran, acak
  attribute vec2 forces; // gravitasi, hambatan
  varying vec4 vTint;
  varying float vAge;
  varying vec2 vUv;

  vec3 particlePosition(float age) {
    float travel = (1.0 - exp(-forces.y * age)) / forces.y;
    vec3 p = origin + velocity * travel;
    p.y += forces.x * (age - travel) / forces.y;
    return p;
  }
`

const SPARK_VERTEX = /* glsl */ `
  ${MOTION}
  void main() {
    float age = uTime - timing.x;
    vAge = age / max(timing.y, 0.0001);
    vTint = tint;
    vUv = position.xy * 2.0;
    if (vAge < 0.0 || vAge >= 1.0 || timing.y <= 0.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
    vec3 p = particlePosition(age);
    p.y = max(p.y, 0.02);
    vec4 view = viewMatrix * vec4(p, 1.0);
    // Debu mengembang, percikan mengecil.
    float size = timing.z * mix(1.0 + vAge * 1.6, 1.0 - vAge * 0.6, tint.a);
    view.xy += position.xy * size;
    gl_Position = projectionMatrix * view;
  }
`

const SPARK_FRAGMENT = /* glsl */ `
  varying vec4 vTint;
  varying float vAge;
  varying vec2 vUv;
  void main() {
    float disc = smoothstep(1.0, mix(0.2, 0.0, vTint.a), length(vUv));
    float alpha = disc * (1.0 - vAge) * mix(0.75, 1.0, vTint.a);
    // Alpha dikali di muka: percikan menambah cahaya, debu dan rumput menutupi.
    gl_FragColor = vec4(vTint.rgb, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    gl_FragColor = vec4(gl_FragColor.rgb * alpha, alpha * (1.0 - vTint.a));
  }
`

const CONFETTI_VERTEX = /* glsl */ `
  ${MOTION}
  varying float vShade;
  void main() {
    float age = uTime - timing.x;
    vAge = age / max(timing.y, 0.0001);
    vTint = tint;
    if (vAge < 0.0 || vAge >= 1.0 || timing.y <= 0.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
    vec3 p = particlePosition(age);
    float seed = timing.w * 6.2831;
    float onFloor = step(p.y, 0.03);
    p.x += sin(age * 2.6 + seed) * 0.25 * (1.0 - onFloor);
    p.y = max(p.y, 0.03);
    float a = mix(age * (3.0 + timing.w * 5.0) + seed, 1.5708, onFloor);
    float b = mix(age * 2.3 + seed * 3.0, seed, onFloor);
    vec3 q = vec3(position.x, position.y * 0.6, 0.0) * timing.z * smoothstep(1.0, 0.9, vAge);
    q = vec3(q.x, q.y * cos(a), q.y * sin(a));
    q = vec3(q.x * cos(b) + q.z * sin(b), q.y, q.z * cos(b) - q.x * sin(b));
    vShade = 0.65 + 0.45 * abs(cos(a + b));
    gl_Position = projectionMatrix * viewMatrix * vec4(p + q, 1.0);
  }
`

const CONFETTI_FRAGMENT = /* glsl */ `
  varying vec4 vTint;
  varying float vShade;
  void main() {
    gl_FragColor = vec4(vTint.rgb * vShade, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`

function createMaterials() {
  const sparks = new ShaderMaterial({
    uniforms: { uTime: { value: 0 } },
    vertexShader: SPARK_VERTEX,
    fragmentShader: SPARK_FRAGMENT,
    transparent: true,
    depthWrite: false,
    blending: CustomBlending,
    blendSrc: OneFactor,
    blendDst: OneMinusSrcAlphaFactor,
  })
  const confetti = new ShaderMaterial({
    uniforms: { uTime: { value: 0 } },
    vertexShader: CONFETTI_VERTEX,
    fragmentShader: CONFETTI_FRAGMENT,
    side: DoubleSide,
  })
  return [sparks, confetti]
}

/** Percikan, rumput, debu, kilat kamera, dan konfeti dalam dua draw call. */
export default function Particles() {
  const materials = useMemo(() => createMaterials(), [])
  const { sparks, confetti } = game.effects

  useFrame(() => {
    materials.forEach((material) => {
      material.uniforms.uTime.value = game.effects.time
    })
  })

  return (
    <>
      <mesh geometry={sparks.geometry} material={materials[0]} frustumCulled={false} renderOrder={3} />
      <mesh geometry={confetti.geometry} material={materials[1]} frustumCulled={false} />
    </>
  )
}
