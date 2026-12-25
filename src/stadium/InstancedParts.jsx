import { useLayoutEffect, useRef } from 'react'
import { Color, Object3D } from 'three'

const dummy = new Object3D()
const tint = new Color()

/**
 * Menggambar banyak salinan satu bentuk dalam satu draw call.
 * items: [{ position, rotation?, scale?, color? }]
 * children: geometri dan material yang dipakai bersama.
 */
export default function InstancedParts({ items, children, ...props }) {
  const mesh = useRef(null)

  useLayoutEffect(() => {
    const target = mesh.current
    items.forEach(({ position, rotation = [0, 0, 0], scale = [1, 1, 1], color }, index) => {
      dummy.position.set(...position)
      dummy.rotation.set(...rotation)
      dummy.scale.set(...scale)
      dummy.updateMatrix()
      target.setMatrixAt(index, dummy.matrix)
      if (color) target.setColorAt(index, tint.set(color))
    })
    target.instanceMatrix.needsUpdate = true
    if (target.instanceColor) target.instanceColor.needsUpdate = true
    target.computeBoundingSphere()
  }, [items])

  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, items.length]} {...props}>
      {children}
    </instancedMesh>
  )
}
