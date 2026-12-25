import { CuboidCollider, CylinderCollider, RigidBody } from '@react-three/rapier'
import { ARENA_COLLIDERS, ARENA_SURFACE } from '../config/colliders'

const SHAPES = { cuboid: CuboidCollider, cylinder: CylinderCollider }

/** Collider statis. Balok tebal mencegah bola cepat menembus dinding. */
export default function ArenaColliders() {
  return (
    <RigidBody type="fixed" colliders={false} {...ARENA_SURFACE}>
      {ARENA_COLLIDERS.map(({ shape, args, position, rotation, groups }) => {
        const Shape = SHAPES[shape]
        return <Shape key={position.join()} args={args} position={position} rotation={rotation} collisionGroups={groups} />
      })}
    </RigidBody>
  )
}
