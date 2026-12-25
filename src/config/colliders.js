import { BARRIER, FIELD, GOAL } from './field'

const { halfLength: X, halfWidth: Z } = FIELD
const { height: H, thickness: T } = BARRIER
const R = GOAL.postRadius
const G = GOAL.width / 2
// Sisi dan atap gawang dibentuk oleh balok ujung, jadi harus lebih tebal dari kedalaman gawang.
const END = GOAL.depth + T
const END_WIDTH = Z + T - G
const POST_HALF = GOAL.height / 2 + R

// Kelompok tabrakan Rapier: 16 bit keanggotaan, 16 bit filter.
const BIT = { arena: 1, ball: 2, robot: 4, robotFence: 8 }
const group = (member, filter) => ((member << 16) | filter) >>> 0
export const COLLISION = {
  arena: group(BIT.arena, BIT.ball | BIT.robot),
  ball: group(BIT.ball, BIT.arena | BIT.robot),
  // Bola bermuatan petir menembus robot, tetapi tetap memantul di arena.
  ballCharged: group(BIT.ball, BIT.arena),
  robot: group(BIT.robot, BIT.arena | BIT.ball | BIT.robot | BIT.robotFence),
  robotFence: group(BIT.robotFence, BIT.robot),
}

const box = (args, position, groups = COLLISION.arena) => ({ shape: 'cuboid', args, position, groups })

/** Semua collider statis arena sebagai data, dipakai oleh game dan simulasi uji. */
export const ARENA_COLLIDERS = [
  // Lantai (permukaan di y = 0) dan batas atas
  box([X + END, 0.5, Z + T], [0, -0.5, 0]),
  box([X + END, 0.5, Z + T], [0, H + 0.5, 0]),
  ...[-1, 1].flatMap((side) => [
    // Sisi panjang lapangan
    box([X + END, H / 2, T / 2], [0, H / 2, side * (Z + T / 2)]),
    // Sisi gawang, atas mistar, dan belakang jaring
    ...[-1, 1].map((edge) =>
      box([END / 2, H / 2, END_WIDTH / 2], [side * (X + END / 2), H / 2, edge * (G + END_WIDTH / 2)]),
    ),
    box([END / 2, (H - GOAL.height) / 2, G], [side * (X + END / 2), (H + GOAL.height) / 2, 0]),
    box([T / 2, GOAL.height / 2, G], [side * (X + GOAL.depth + T / 2), GOAL.height / 2, 0]),
    // Pagar khusus robot, supaya robot tidak masuk ke jaring
    box([T / 2, H / 2, G], [side * (X + T / 2), H / 2, 0], COLLISION.robotFence),
    // Tiang dan mistar
    ...[-1, 1].map((edge) => ({
      shape: 'cylinder',
      args: [POST_HALF, R],
      position: [side * X, POST_HALF, edge * (G + R)],
      groups: COLLISION.arena,
    })),
    {
      shape: 'cylinder',
      args: [G + R, R],
      position: [side * X, GOAL.height + R, 0],
      rotation: [Math.PI / 2, 0, 0],
      groups: COLLISION.arena,
    },
  ]),
]

export const ARENA_SURFACE = { friction: 0.8, restitution: 0.4 }
