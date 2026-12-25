import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { EMOTE_KEYS, GACHA, KINDS, PRIZES, RARITIES, REWARDS } from '../../config/cosmetics'
import { game } from '../../match/game'
import { useGameState } from '../../match/useGameState'

const TABS = { gacha: 'Gacha', skin: 'Skin', bola: 'Bola', emote: 'Emote' }
const photo = (kind, id) => `/koleksi/${kind}-${id}.webp`
const itemOf = ({ kind, id }) => KINDS[kind].items[id]
const number = (value) => value.toLocaleString('id-ID')

function Coins() {
  const coins = useGameState((state) => state.collection.coins)
  return (
    <p className="coins">
      <b>{number(coins)}</b> koin
    </p>
  )
}

function Odds() {
  return (
    <table className="odds">
      <caption>Peluang tiap tarikan</caption>
      <tbody>
        {Object.entries(RARITIES).map(([id, { label, chance, refund }]) => (
          <tr key={id} data-rarity={id}>
            <th scope="row">{label}</th>
            <td>{chance}%</td>
            <td>{PRIZES.filter((prize) => prize.rarity === id).length} barang</td>
            <td>kembar jadi {refund} koin</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

function GachaTab({ onDraw }) {
  const { coins, misses, owned } = useGameState((state) => state.collection)
  const have = PRIZES.filter(({ kind, id }) => owned[kind].includes(id)).length
  const isComplete = have === PRIZES.length
  const left = GACHA.guaranteeAt - misses
  const need = GACHA.price - coins

  return (
    <div className="gacha">
      <p className="gacha-count">
        <b>{have}</b> dari {PRIZES.length} barang
      </p>
      {isComplete ? (
        <p>Koleksimu sudah lengkap. Tidak ada lagi yang perlu dibuka.</p>
      ) : (
        <>
          <div className="gacha-buttons">
            {[1, 5].map((times) => (
              <button key={times} type="button" className={times === 1 ? 'primary' : ''} disabled={coins < GACHA.price * times} onClick={() => onDraw(times)}>
                Buka {times} <small>{number(GACHA.price * times)} koin</small>
              </button>
            ))}
          </div>
          <p>
            {need > 0 && `Kurang ${need} koin lagi. `}
            {left === 1 ? 'Tarikan berikutnya pasti Epik atau Legendaris.' : `Epik atau Legendaris pasti keluar paling lambat ${left} tarikan lagi.`}
          </p>
        </>
      )}
      <Odds />
      <p className="gacha-note">
        Barang yang belum kamu punya didahulukan. Koin hanya dari bermain: menang {REWARDS.menang}, seri {REWARDS.seri}, kalah {REWARDS.kalah}, tiap gol timmu {REWARDS.goal}. Tidak bisa dibeli
        dengan uang, dan barangnya hanya mengubah tampilan.
      </p>
    </div>
  )
}

/** Hasil dibuka satu per satu. Panel baru muncul setelah peti terbuka. */
function Reveal({ results, onDone }) {
  const [index, setIndex] = useState(0)
  const isOpening = useGameState((state) => state.gachaView === 'tendang')
  const action = useRef(null)
  const prize = results[index]
  const { label, note } = itemOf(prize)
  const rest = results.length - index - 1

  // Sebelum layar digambar, supaya hasilnya tidak sempat terlihat lebih dulu.
  useLayoutEffect(() => game.openChest(prize, { isQuick: index > 0 }), [prize, index])
  useEffect(() => action.current?.focus(), [isOpening, index])

  if (isOpening) {
    return (
      <button ref={action} type="button" className="skip-opening" onClick={() => game.gacha?.skip()}>
        Lewati
      </button>
    )
  }
  return (
    <div className="reveal" data-rarity={prize.rarity} key={index}>
      <p className="reveal-rarity">
        {RARITIES[prize.rarity].label}, {KINDS[prize.kind].label.toLowerCase()}
      </p>
      <h2>{label}</h2>
      <p>{note}</p>
      <p role="status">{prize.isNew ? 'Barang baru, masuk ke koleksimu.' : `Sudah punya, diganti ${prize.refund} koin.`}</p>
      <div className="reveal-actions">
        <button ref={action} type="button" className="primary" onClick={() => (rest ? setIndex(index + 1) : onDone(prize))}>
          {rest ? `Berikutnya, sisa ${rest}` : 'Lihat di koleksi'}
        </button>
        <button type="button" onClick={() => onDone(rest ? prize : null)}>
          {rest ? 'Lewati semua' : 'Buka lagi'}
        </button>
      </div>
    </div>
  )
}

function ItemButton({ kind, id, isOwned, isWorn, isChosen, onChoose }) {
  const { label, rarity } = KINDS[kind].items[id]
  return (
    <button type="button" className="item" data-rarity={rarity} data-owned={isOwned} aria-pressed={isChosen} onClick={() => onChoose(id)}>
      <img src={photo(kind, id)} alt="" loading="lazy" />
      <span>{label}</span>
      {isWorn && <em>Dipakai</em>}
    </button>
  )
}

function EmoteSlots({ id, isOwned }) {
  const emotes = useGameState((state) => state.collection.equipped.emotes)
  return (
    <div className="emote-slots">
      {EMOTE_KEYS.map((key, slot) => (
        <button key={key} type="button" disabled={!isOwned} aria-pressed={emotes[slot] === id} onClick={() => game.collection.setEmote(slot, id)}>
          <b>{key}</b> {emotes[slot] ? KINDS.emote.items[emotes[slot]].label : 'Kosong'}
        </button>
      ))}
    </div>
  )
}

function ItemTab({ kind, first }) {
  const { owned, equipped } = useGameState((state) => state.collection)
  const worn = kind === 'emote' ? equipped.emotes : [equipped[kind]]
  const [chosen, setChosen] = useState(first ?? worn.find(Boolean) ?? KINDS[kind].starter)
  const { items } = KINDS[kind]
  const { label, note, rarity } = items[chosen]
  const isOwned = owned[kind].includes(chosen)

  useEffect(() => game.showPreview({ kind, id: chosen }), [kind, chosen])

  return (
    <>
      <div className="items">
        {Object.keys(items).map((id) => (
          <ItemButton key={id} kind={kind} id={id} isOwned={owned[kind].includes(id)} isWorn={worn.includes(id)} isChosen={id === chosen} onChoose={setChosen} />
        ))}
      </div>
      <div className="item-detail" data-rarity={rarity}>
        <div>
          <h2>{label}</h2>
          <p>{rarity ? `${RARITIES[rarity].label}. ${note}` : note}</p>
        </div>
        {kind === 'emote' ? (
          <EmoteSlots id={chosen} isOwned={isOwned} />
        ) : (
          <button type="button" className="primary" disabled={!isOwned || worn.includes(chosen)} onClick={() => game.collection.wear(kind, chosen)}>
            {worn.includes(chosen) ? 'Sedang dipakai' : isOwned ? 'Pakai' : 'Belum punya'}
          </button>
        )}
      </div>
    </>
  )
}

export default function CollectionScreen() {
  const [tab, setTab] = useState('gacha')
  const [results, setResults] = useState(null)
  const [first, setFirst] = useState(null)
  const panel = useRef(null)
  const isReady = useGameState((state) => state.ready)
  const isOpening = useGameState((state) => state.gachaView === 'tendang')

  useEffect(() => {
    const measure = () => {
      game.panelLeft = panel.current.getBoundingClientRect().left / window.innerWidth
    }
    measure()
    window.addEventListener('resize', measure)
    return () => window.removeEventListener('resize', measure)
  }, [])

  useEffect(() => {
    if (tab !== 'gacha' || !isReady) return undefined
    game.showGacha()
    return () => game.hideGacha()
  }, [tab, isReady])

  const open = (next, id = null) => {
    setResults(null)
    setFirst(id)
    setTab(next)
  }
  const finish = (prize) => {
    if (prize) open(prize.kind, prize.id)
    else {
      game.gacha?.rest()
      game.store.set({ gachaView: 'siap' })
      setResults(null)
    }
  }

  return (
    <div className="collection">
      <div ref={panel} className="collection-panel" data-opening={isOpening}>
        <div className="collection-bar">
          <div className="tabs" role="group" aria-label="Koleksi">
            {Object.entries(TABS).map(([id, label]) => (
              <button key={id} type="button" aria-pressed={id === tab} onClick={() => open(id)}>
                {label}
              </button>
            ))}
          </div>
          <Coins />
        </div>
        {results ? (
          <Reveal results={results} onDone={finish} />
        ) : tab === 'gacha' ? (
          <GachaTab onDraw={(times) => setResults(game.collection.draw(times))} />
        ) : (
          <ItemTab key={tab} kind={tab} first={first} />
        )}
      </div>
    </div>
  )
}
