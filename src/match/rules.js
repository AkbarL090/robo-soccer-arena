import { BALL } from '../config/ball'
import { FIELD, GOAL } from '../config/field'
import { FORMATION } from '../config/match'

/** Arah serang: Tim A ke X positif, Tim B ke X negatif. */
export const ATTACK_DIRECTION = { A: 1, B: -1 }
export const opponentOf = (team) => (team === 'A' ? 'B' : 'A')

/** Tim yang mencetak gol, atau null. Seluruh bola harus melewati garis gawang. */
export function goalScoredBy({ x, y, z }) {
  if (Math.abs(x) <= FIELD.halfLength + BALL.radius) return null
  if (Math.abs(z) > GOAL.width / 2 || y > GOAL.height) return null
  return x > 0 ? 'A' : 'B'
}

export function kickoffPosition(team, slot, kickingTeam) {
  const direction = ATTACK_DIRECTION[team]
  const [x, z] = FORMATION[team === kickingTeam ? 'kicking' : 'waiting'][slot]
  return { x: x * direction, z: z * direction, facing: (direction * Math.PI) / 2 }
}

/** Baris depan kedua tim di menu. Slot 1 menjadi kapten, kiper berdiri di ujung. */
const LINEUP = [
  [3.55, -0.5],
  [0.95, 0.75],
  [2.2, 0.15],
  [4.75, -1.05],
  [5.9, -1.6],
]
export function lineupPosition({ team, slot }) {
  const [x, z] = LINEUP[slot]
  return { x: x * -ATTACK_DIRECTION[team], z, facing: ATTACK_DIRECTION[team] * 0.16 }
}

export function resultOf(score) {
  if (score.A === score.B) return 'seri'
  return score.A > score.B ? 'A' : 'B'
}
