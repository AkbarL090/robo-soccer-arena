// Kecepatan robot sama di semua tingkat. Yang berbeda hanya kualitas keputusan.
export const DIFFICULTIES = {
  mudah: { label: 'Mudah', thinkInterval: 0.38, aimError: 0.17, aggression: 0.12, shootRange: 7.5, sprintStamina: 0.65, fireChance: 0.1, weaponError: 0.13, skillChance: 0.08 },
  normal: { label: 'Normal', thinkInterval: 0.22, aimError: 0.09, aggression: 0.3, shootRange: 9.5, sprintStamina: 0.4, fireChance: 0.17, weaponError: 0.075, skillChance: 0.2 },
  sulit: { label: 'Sulit', thinkInterval: 0.13, aimError: 0.04, aggression: 0.55, shootRange: 11, sprintStamina: 0.2, fireChance: 0.26, weaponError: 0.04, skillChance: 0.4 },
}

// Rekan satu tim selalu bermain di tingkat ini, apa pun tingkat lawannya.
export const TEAMMATE_DIFFICULTY = 'normal'
export const DEFAULT_DIFFICULTY = 'normal'
