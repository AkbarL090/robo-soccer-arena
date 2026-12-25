import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { CanvasTexture, Object3D } from 'three'
import { game } from '../match/game'

const MAX_COUNT = 11
const dummy = new Object3D()

function createBlobTexture() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 64
  const ctx = canvas.getContext('2d')
  const fade = ctx.createRadialGradient(32, 32, 4, 32, 32, 32)
  fade.addColorStop(0, 'rgba(0,0,0,0.6)')
  fade.addColorStop(1, 'rgba(0,0,0,0)')
  ctx.fillStyle = fade
  ctx.fillRect(0, 0, 64, 64)
  return new CanvasTexture(canvas)
}

/** Bayangan bulat murah untuk kualitas rendah. */
export default function BlobShadows() {
  const mesh = useRef(null)
  const texture = useMemo(() => createBlobTexture(), [])

  useFrame(() => {
    if (!game.stage) return
    const { robots, ball } = game.stage
    mesh.current.count = robots.length + 1
    ;[...robots, ball].forEach((item, index) => {
      const size = item === ball ? 0.5 : 1.15
      dummy.position.set(item.x, 0.012, item.z)
      dummy.rotation.x = -Math.PI / 2
      dummy.scale.setScalar(size)
      dummy.updateMatrix()
      mesh.current.setMatrixAt(index, dummy.matrix)
    })
    mesh.current.instanceMatrix.needsUpdate = true
  }, -1)

  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, MAX_COUNT]} frustumCulled={false}>
      <planeGeometry />
      <meshBasicMaterial map={texture} transparent depthWrite={false} />
    </instancedMesh>
  )
}
