import { useRef } from 'react'
import { WEAPONS, weaponReach } from '../../config/weapons'
import { game } from '../../match/game'
import { useGameState } from '../../match/useGameState'
import { usePanelEdge } from './usePanelEdge'

const share = (value, most) => Math.min(1, Math.max(0.06, value / most))

/** Nilai 0 sampai 1 untuk batang perbandingan, dihitung dari angka yang dipakai permainan. */
const STATS = {
  Daya: ({ damage, pellets = 1 }) => share(damage * pellets, 60),
  Laju: ({ interval }) => share(1 / interval, 13),
  Jarak: (weapon) => share(weaponReach(weapon), 30),
  Akurasi: ({ spread }) => share(0.11 - spread, 0.11),
  Dorongan: ({ push, pellets = 1 }) => share(push * pellets, 12),
  Peluru: ({ magazine }) => share(magazine, 40),
}

export default function WeaponScreen() {
  const panel = useRef(null)
  const chosen = useGameState((state) => state.weapon)
  const weapon = WEAPONS[chosen]
  usePanelEdge(panel)

  return (
    <div className="collection">
      <div ref={panel} className="collection-panel">
        <p className="weapon-rule">Satu senjata dibawa sepanjang laga. Motifnya bisa diganti di Koleksi.</p>
        <div className="items weapon-items">
          {Object.entries(WEAPONS).map(([id, { label, type }]) => (
            <button key={id} type="button" className="item" aria-pressed={id === chosen} onClick={() => game.setOption('weapon', id)}>
              <img src={`/senjata/${id}.webp`} alt="" />
              <span>
                <b>{label}</b> {type}
              </span>
            </button>
          ))}
        </div>
        <div className="item-detail weapon-detail">
          <div>
            <h2>
              {weapon.label} <small>{weapon.type}</small>
            </h2>
            <p>{weapon.note}</p>
          </div>
          <dl className="stats">
            {Object.entries(STATS).map(([label, measure]) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd style={{ '--share': measure(weapon) }} />
              </div>
            ))}
          </dl>
          <button type="button" className="primary" onClick={() => game.closeWeapons()}>
            Pakai
          </button>
        </div>
      </div>
    </div>
  )
}
