import { useEffect, useMemo } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { useGameState } from '../match/useGameState'
import { game } from '../match/game'
import { updateAim } from './aim'
import { updateBallHint } from './ballHint'
import { CameraDirector } from './cameraDirector'

export default function CameraRig() {
  const director = useMemo(() => new CameraDirector(), [])
  const get = useThree((state) => state.get)
  const mode = useGameState((state) => {
    if (state.phase === 'menu') return 'menu'
    return state.replaying ? 'ulang' : state.cameraMode
  })

  useEffect(() => {
    director.setMode(mode)
  }, [director, mode])

  // Dijalankan setelah simulasi, supaya kamera tidak tertinggal satu frame.
  useFrame((state, delta) => {
    const { camera, size } = get()
    director.update(camera, size.width / size.height, game, delta)
    updateBallHint(camera, game)
    updateAim(camera, game)
    Object.assign(game.audio.listener, { x: camera.position.x, z: camera.position.z, yaw: director.yaw })
  })
  return null
}
