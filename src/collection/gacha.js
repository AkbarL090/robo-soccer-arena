import { GACHA, PRIZES, RARITIES, REWARDS } from '../config/cosmetics.js'

/** Bilangan acak 0 sampai 1 dari pembangkit acak browser. */
export const randomUnit = () => crypto.getRandomValues(new Uint32Array(1))[0] / 2 ** 32

function pickRarity(rarities, random) {
  const total = rarities.reduce((sum, id) => sum + RARITIES[id].chance, 0)
  let point = random() * total
  for (const id of rarities) {
    point -= RARITIES[id].chance
    if (point < 0) return id
  }
  return rarities[rarities.length - 1]
}

/**
 * Satu tarikan. `misses` = jumlah tarikan berturut-turut tanpa Epik atau Legendaris.
 * Setelah kelangkaannya terpilih, barang yang belum dimiliki didahulukan.
 * Peluang yang dipakai di sini sama dengan angka yang ditampilkan di layar gacha.
 */
export function drawPrize(misses, isOwned = () => false, random = randomUnit) {
  const isGuaranteed = misses + 1 >= GACHA.guaranteeAt
  const rarity = pickRarity(isGuaranteed ? GACHA.guaranteed : Object.keys(RARITIES), random)
  const all = PRIZES.filter((prize) => prize.rarity === rarity)
  const fresh = all.filter((prize) => !isOwned(prize))
  const pool = fresh.length ? fresh : all
  return pool[Math.min(pool.length - 1, Math.floor(random() * pool.length))]
}

/** Koin dari satu pertandingan yang selesai. */
export function matchReward(score, team) {
  const mine = score[team]
  const theirs = score[team === 'A' ? 'B' : 'A']
  const result = mine > theirs ? 'menang' : mine < theirs ? 'kalah' : 'seri'
  const goals = Math.min(mine, REWARDS.maxGoals)
  return { result, goals, coins: REWARDS[result] + goals * REWARDS.goal }
}
