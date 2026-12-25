import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Color, Object3D } from 'three'
import { WEAPONS } from '../config/weapons'
import { game } from '../match/game'
import { clamp } from '../match/math'

const MAX = 128
const dummy = new Object3D()
const COLORS = { A: new Color('#ff7a1f').multiplyScalar(1.5), B: new Color('#4a8dff').multiplyScalar(1.5) }

/** Semua peluru dalam satu draw call. */
export default function Projectiles() {
  const mesh = useRef(null)

  useFrame(({ camera }) => {
    const shots = game.stage?.combat.projectiles ?? []
    const count = Math.min(shots.length, MAX)
    mesh.current.count = count
    if (!count) return
    for (let i = 0; i < count; i++) {
      const shot = shots[i]
      const [width, length] = WEAPONS[shot.weapon].trace
      dummy.position.set(shot.x, shot.y, shot.z)
      dummy.lookAt(shot.x + shot.vx, shot.y + shot.vy, shot.z + shot.vz)
      // Peluru yang baru keluar tidak boleh memenuhi layar pada mode mata robot.
      const size = clamp((dummy.position.distanceTo(camera.position) - 0.9) / 2, 0, 1)
      dummy.scale.set(width, width, length).multiplyScalar(size)
      dummy.updateMatrix()
      mesh.current.setMatrixAt(i, dummy.matrix)
      mesh.current.setColorAt(i, COLORS[shot.team])
    }
    mesh.current.instanceMatrix.needsUpdate = true
    mesh.current.instanceColor.needsUpdate = true
  })

  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, MAX]} frustumCulled={false}>
      <sphereGeometry args={[1, 10, 8]} />
      <meshBasicMaterial />
    </instancedMesh>
  )
}
