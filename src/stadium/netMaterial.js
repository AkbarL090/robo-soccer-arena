import { DoubleSide, MeshBasicMaterial, Vector3 } from 'three'
import { createNetTexture } from './textures'

/** Jaring yang melendut di titik benturan bola. */
export function createNetMaterial(depth) {
  const hit = { value: new Vector3(0, 1, 0) }
  const material = new MeshBasicMaterial({
    map: createNetTexture(),
    color: '#cfd6dd',
    transparent: true,
    opacity: 0.75,
    depthWrite: false,
    side: DoubleSide,
  })
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uHit = hit
    shader.vertexShader = `uniform vec3 uHit;\n${shader.vertexShader}`.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
      vec2 gap = vec2(position.z - uHit.x, position.y - uHit.y);
      // Tepi jaring tetap terikat pada rangka.
      float slack = smoothstep(0.0, ${depth.toFixed(2)}, position.x) * smoothstep(0.0, 0.3, position.y) * smoothstep(2.06, 1.7, abs(position.z));
      transformed.x += uHit.z * exp(-dot(gap, gap) * 1.6) * slack;`,
    )
  }
  material.userData.setHit = (x, y, push) => hit.value.set(x, y, push)
  return material
}
