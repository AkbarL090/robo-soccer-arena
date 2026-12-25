import { useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import { CylinderGeometry, PlaneGeometry } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { FIELD, GOAL } from '../config/field'
import { game } from '../match/game'
import { createNetMaterial } from './netMaterial'

const NET_CELL = 0.12
const { width, height, depth, postRadius: R } = GOAL
const POST_Z = width / 2 + R
const BAR_Y = height + R

function tube(radius, length, axis, [x, y, z]) {
  const geometry = new CylinderGeometry(radius, radius, length, 14)
  if (axis === 'x') geometry.rotateZ(Math.PI / 2)
  if (axis === 'z') geometry.rotateX(Math.PI / 2)
  return geometry.translate(x, y, z)
}

function merge(parts) {
  const merged = mergeGeometries(parts)
  parts.forEach((part) => part.dispose())
  return merged
}

// Tiang dan mistar. Bukaan bersihnya tepat 4 x 2 m.
function createFrame() {
  return merge([
    tube(R, BAR_Y + R, 'y', [0, (BAR_Y + R) / 2, -POST_Z]),
    tube(R, BAR_Y + R, 'y', [0, (BAR_Y + R) / 2, POST_Z]),
    tube(R, POST_Z * 2, 'z', [0, BAR_Y, 0]),
  ])
}

function createSupport() {
  const r = 0.03
  const parts = [
    tube(r, POST_Z * 2, 'z', [depth, BAR_Y, 0]),
    tube(r, POST_Z * 2, 'z', [depth, r, 0]),
  ]
  for (const side of [-1, 1]) {
    parts.push(
      tube(r, BAR_Y, 'y', [depth, BAR_Y / 2, side * POST_Z]),
      tube(r, depth, 'x', [depth / 2, BAR_Y, side * POST_Z]),
      tube(r, depth, 'x', [depth / 2, r, side * POST_Z]),
    )
  }
  return merge(parts)
}

function createNet() {
  const panel = (sizeU, sizeV) => {
    const plane = new PlaneGeometry(sizeU, sizeV, Math.round(sizeU / 0.25), Math.round(sizeV / 0.25))
    const uv = plane.attributes.uv
    for (let i = 0; i < uv.count; i++) {
      uv.setXY(i, (uv.getX(i) * sizeU) / NET_CELL, (uv.getY(i) * sizeV) / NET_CELL)
    }
    return plane
  }
  return merge([
    panel(POST_Z * 2, BAR_Y).rotateY(-Math.PI / 2).translate(depth, BAR_Y / 2, 0),
    panel(depth, POST_Z * 2).rotateX(-Math.PI / 2).translate(depth / 2, BAR_Y, 0),
    panel(depth, BAR_Y).translate(depth / 2, BAR_Y / 2, -POST_Z),
    panel(depth, BAR_Y).translate(depth / 2, BAR_Y / 2, POST_Z),
  ])
}

/** side: -1 untuk gawang Tim A, 1 untuk gawang Tim B. */
export default function Goal({ side, team }) {
  const frame = useMemo(() => createFrame(), [])
  const support = useMemo(() => createSupport(), [])
  const net = useMemo(() => createNet(), [])
  const netMaterial = useMemo(() => createNetMaterial(depth), [])

  useFrame(() => {
    const { x, y, push } = game.effects.nets[side]
    // Gawang Tim A diputar 180 derajat, jadi arah lebarnya terbalik.
    netMaterial.userData.setHit(side * x, y, push)
  })

  return (
    <group position-x={side * FIELD.halfLength} rotation-y={side < 0 ? Math.PI : 0}>
      <mesh geometry={frame} castShadow receiveShadow>
        <meshLambertMaterial color="#f7f8f9" />
      </mesh>
      <mesh geometry={support} castShadow>
        <meshLambertMaterial color={team.accent} />
      </mesh>
      <mesh geometry={net} material={netMaterial} />
    </group>
  )
}
