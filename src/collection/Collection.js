import { BALLS, DEFAULT_BALL, DEFAULT_EMOTES, DEFAULT_FINISH, DEFAULT_SKIN, EMOTES, FINISHES, GACHA, KINDS, PRIZES, RARITIES, SKINS } from '../config/cosmetics.js'
import { DEFAULT_WEAPON, WEAPONS } from '../config/weapons.js'
import { drawPrize, randomUnit } from './gacha.js'

const KEY = 'robo-soccer-arena-koleksi'

const count = (value, fallback) => (Number.isSafeInteger(value) && value >= 0 ? value : fallback)
const has = (items, id) => typeof id === 'string' && Object.hasOwn(items, id)

/** Data dari penyimpanan browser bisa rusak atau dari versi lama, jadi diperiksa satu per satu. */
export function cleanCollection(saved) {
  const data = saved && typeof saved === 'object' ? saved : {}
  const owned = {}
  for (const [kind, { items, starter }] of Object.entries(KINDS)) {
    const list = Array.isArray(data.owned?.[kind]) ? data.owned[kind] : []
    owned[kind] = [...new Set([starter, ...list.filter((id) => has(items, id))])]
  }
  const equipped = data.equipped ?? {}
  const emotes = DEFAULT_EMOTES.map((id, slot) => {
    const chosen = Array.isArray(equipped.emotes) ? equipped.emotes[slot] : id
    return owned.emote.includes(chosen) ? chosen : null
  })
  return {
    coins: count(data.coins, GACHA.startCoins),
    misses: Math.min(count(data.misses, 0), GACHA.guaranteeAt - 1),
    owned,
    equipped: {
      skin: owned.skin.includes(equipped.skin) ? equipped.skin : DEFAULT_SKIN,
      bola: owned.bola.includes(equipped.bola) ? equipped.bola : DEFAULT_BALL,
      senjata: owned.senjata.includes(equipped.senjata) ? equipped.senjata : DEFAULT_FINISH,
      emotes,
    },
  }
}

/** Browser bisa menolak akses penyimpanan sama sekali, misalnya di mode privat tertentu. */
function browserStorage() {
  try {
    return globalThis.localStorage
  } catch {
    return null
  }
}

/** Koin, barang yang dimiliki, dan yang sedang dipakai. Tersimpan di browser ini saja. */
export class Collection {
  constructor({ onChange, storage = browserStorage(), random = randomUnit }) {
    this.onChange = onChange
    this.storage = storage
    this.random = random
    this.state = this.read()
  }

  read() {
    if (!this.storage) return this.state ?? cleanCollection(null)
    try {
      return cleanCollection(JSON.parse(this.storage.getItem(KEY)))
    } catch {
      return this.state ?? cleanCollection(null)
    }
  }

  /** Dibaca ulang sebelum diubah, supaya tab lain yang terbuka tidak saling menimpa. */
  change(update) {
    const next = structuredClone(this.read())
    const result = update(next)
    this.state = next
    try {
      this.storage?.setItem(KEY, JSON.stringify(next))
    } catch {
      // Penyimpanan diblokir browser: koleksi tetap berlaku selama halaman terbuka.
    }
    this.onChange(next)
    return result
  }

  get isComplete() {
    return PRIZES.every(({ kind, id }) => this.state.owned[kind].includes(id))
  }

  earn(coins) {
    this.change((state) => {
      state.coins += coins
    })
  }

  /** Mengembalikan daftar hasil, atau null jika koinnya kurang. Barang kembar diganti koin. */
  draw(times) {
    return this.change((state) => {
      if (state.coins < GACHA.price * times) return null
      return Array.from({ length: times }, () => {
        const prize = drawPrize(state.misses, ({ kind, id }) => state.owned[kind].includes(id), this.random)
        state.coins -= GACHA.price
        state.misses = GACHA.guaranteed.includes(prize.rarity) ? 0 : state.misses + 1
        const list = state.owned[prize.kind]
        const isNew = !list.includes(prize.id)
        const refund = isNew ? 0 : RARITIES[prize.rarity].refund
        state.coins += refund
        if (isNew) {
          list.push(prize.id)
          const free = state.equipped.emotes.indexOf(null)
          if (prize.kind === 'emote' && free >= 0) state.equipped.emotes[free] = prize.id
        }
        return { ...prize, isNew, refund }
      })
    })
  }

  wear(kind, id) {
    this.change((state) => {
      if (state.owned[kind].includes(id)) state.equipped[kind] = id
    })
  }

  /** Emote yang sudah terpasang di tombol lain bertukar tempat. */
  setEmote(slot, id) {
    this.change(({ owned, equipped: { emotes } }) => {
      if (!owned.emote.includes(id)) return
      const old = emotes.indexOf(id)
      if (old >= 0) emotes[old] = emotes[slot]
      emotes[slot] = id
    })
  }
}

// ---------- Tampilan yang dikirim ke pemain lain ----------

/** Skin robot, senjata yang dibawa, dan motifnya, dalam satu teks pendek. */
export const packLook = ({ skin, weapon, finish }) => [skin, weapon, finish].join(',')
/** Isi kiriman orang lain diperiksa, karena bisa berasal dari versi game yang berbeda. */
export function readLook(look) {
  const [skin, weapon, finish] = typeof look === 'string' ? look.split(',') : []
  return {
    skin: has(SKINS, skin) ? skin : DEFAULT_SKIN,
    weapon: has(WEAPONS, weapon) ? weapon : DEFAULT_WEAPON,
    finish: has(FINISHES, finish) ? finish : DEFAULT_FINISH,
  }
}
export const readBall = (id) => (has(BALLS, id) ? id : DEFAULT_BALL)
export const isEmote = (id) => has(EMOTES, id)
