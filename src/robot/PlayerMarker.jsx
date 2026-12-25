import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Color } from 'three'
import { choosePassTarget } from '../ball/actions'
import { game } from '../match/game'
import { lerp } from '../match/math'

const IDLE = new Color('#ff8a3d')
const CHARGED = new Color('#ffe9c9')

function follow(object, robot, y) {
  const { previous } = robot
  object.position.set(lerp(previous.x, robot.x, game.alpha), y, lerp(previous.z, robot.z, game.alpha))
}

/** Cincin robot yang dikendalikan, cincin tenaga tendangan, dan penanda penerima operan. */
export default function PlayerMarker() {
  const marker = useRef(null)
  const ring = useRef(null)
  const charge = useRef(null)
  const receiver = useRef(null)

  useFrame(() => {
    const { stage } = game
    const robot = stage?.controlled
    marker.current.visible = Boolean(robot) && !game.isFirstPerson
    const target = robot && stage.owner === robot ? choosePassTarget(robot, stage.robots) : null
    receiver.current.visible = Boolean(target)
    if (!robot) return

    follow(marker.current, robot, 0.02)
    marker.current.rotation.y = robot.facing
    ring.current.color.lerpColors(IDLE, CHARGED, robot.charge)
    charge.current.visible = robot.charge > 0
    charge.current.scale.setScalar(1.75 - robot.charge * 0.75)

    if (target) {
      follow(receiver.current, target, 0.02)
      receiver.current.rotation.y += game.viewDelta * 1.6
    }
  }, -1)

  return (
    <>
      <group ref={marker} visible={false}>
        <mesh rotation-x={-Math.PI / 2}>
          <ringGeometry args={[0.44, 0.53, 40]} />
          <meshBasicMaterial ref={ring} color="#ff8a3d" toneMapped={false} />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, Math.PI / 6]} position-z={0.72}>
          <circleGeometry args={[0.13, 3]} />
          <meshBasicMaterial color="#ff8a3d" toneMapped={false} />
        </mesh>
        {/* Mengecil menuju cincin utama. Saat bertemu, tenaga sudah penuh. */}
        <mesh ref={charge} rotation-x={-Math.PI / 2} position-y={0.004} visible={false}>
          <ringGeometry args={[0.53, 0.57, 40]} />
          <meshBasicMaterial color="#ffe9c9" toneMapped={false} />
        </mesh>
      </group>
      <group ref={receiver} visible={false}>
        {[0, 1, 2].map((part) => (
          <mesh key={part} rotation-x={-Math.PI / 2}>
            <ringGeometry args={[0.46, 0.53, 14, 1, (part * Math.PI * 2) / 3, Math.PI / 2.4]} />
            <meshBasicMaterial color="#ffffff" toneMapped={false} />
          </mesh>
        ))}
      </group>
    </>
  )
}
