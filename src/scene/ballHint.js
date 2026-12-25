import { Vector3 } from 'three'
import { clamp } from '../match/math'

const EDGE = 0.86
const point = new Vector3()

/** Menghitung letak panah di tepi layar saat bola berada di luar pandangan. */
export function updateBallHint(camera, { stage, ballHint }) {
  if (!stage || stage.isReplay || stage.phase !== 'playing' || (stage.owner && stage.owner === stage.controlled)) {
    ballHint.visible = false
    return
  }
  point.copy(stage.ball).applyMatrix4(camera.matrixWorldInverse)
  const behind = point.z > 0
  point.applyMatrix4(camera.projectionMatrix)
  // Titik di belakang kamera terproyeksi terbalik.
  let x = behind ? -point.x : point.x
  let y = behind ? -point.y : point.y
  ballHint.visible = behind || Math.abs(x) > 1 || Math.abs(y) > 1
  if (!ballHint.visible) return
  const scale = Math.max(Math.abs(x), Math.abs(y), 0.0001)
  x = clamp((x / scale) * EDGE, -EDGE, EDGE)
  y = clamp((y / scale) * EDGE, -EDGE, EDGE)
  Object.assign(ballHint, { x, y, angle: Math.atan2(x, y) })
}
