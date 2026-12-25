import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Quaternion, Vector3 } from 'three'
import { game } from '../match/game'
import { lerp } from '../match/math'
import { useGameState } from '../match/useGameState'
import { createBallSkin } from './ballSkins'

const TILT = new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), 0.3)
const UP = new Vector3(0, 1, 0)
const spin = new Quaternion()

export default function Ball({ castShadow }) {
  const mesh = useRef(null)
  const id = useGameState((state) => state.ballSkin)
  const skin = useMemo(() => createBallSkin(id), [id])
  useEffect(() => () => skin.dispose(), [skin])

  useFrame(({ clock }) => {
    if (!game.stage) return
    const { ball } = game.stage
    const { previous } = ball
    mesh.current.position.set(
      lerp(previous.x, ball.x, game.alpha),
      lerp(previous.y, ball.y, game.alpha),
      lerp(previous.z, ball.z, game.alpha),
    )
    // Di menu, bola berputar pelan supaya seluruh motifnya terlihat.
    if (game.stage.phase === 'menu') mesh.current.quaternion.copy(TILT).multiply(spin.setFromAxisAngle(UP, clock.elapsedTime * 0.7))
    else mesh.current.quaternion.copy(ball.rotation)
  }, -1)

  return <mesh ref={mesh} geometry={skin.geometry} material={skin.material} castShadow={castShadow} />
}
