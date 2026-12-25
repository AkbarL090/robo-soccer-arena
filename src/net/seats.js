import { SEAT_ORDER } from '../config/online'

/**
 * Membagi robot kepada orang: tim pilihannya dulu, lalu tim sebelah jika penuh.
 * Pemain yang sudah punya robot tidak dipindahkan.
 */
export function assignSeats(players, teamSize, current = new Map()) {
  const seats = new Map(current)
  const taken = new Set(seats.values())
  for (const { uid, team } of players) {
    if (seats.has(uid)) continue
    const order = [team, team === 'A' ? 'B' : 'A'].flatMap((side) => SEAT_ORDER.filter((slot) => slot < teamSize).map((slot) => `${side}${slot + 1}`))
    const seat = order.find((id) => !taken.has(id))
    if (!seat) continue
    taken.add(seat)
    seats.set(uid, seat)
  }
  return seats
}
