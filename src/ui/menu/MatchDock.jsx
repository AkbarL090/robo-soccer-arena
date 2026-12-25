import { useEffect, useRef } from 'react'
import { DIFFICULTIES } from '../../config/ai'
import { ARENAS } from '../../config/arenas'
import { GAME_MODES, TEAM_SIZES, WEAPONS } from '../../config/weapons'
import { game } from '../../match/game'
import { useGameState } from '../../match/useGameState'
import OptionGroup from '../OptionGroup'

function ArenaPicker({ value, onChange }) {
  const list = useRef(null)
  useEffect(() => {
    list.current.querySelector('[aria-pressed="true"]')?.scrollIntoView({ block: 'nearest', inline: 'center' })
  }, [value])
  return (
    <div ref={list} className="arena-strip" role="group" aria-label="Lapangan">
      {Object.entries(ARENAS).map(([id, { label }]) => (
        <button key={id} type="button" aria-pressed={id === value} style={{ backgroundImage: `url(/arena/${id}.jpg)` }} onClick={() => onChange(id)}>
          <span>{label}</span>
        </button>
      ))}
    </div>
  )
}

/** Senjata yang dibawa pemain sepanjang laga. */
function WeaponButton() {
  const weapon = useGameState((state) => state.weapon)
  return (
    <button type="button" className="weapon-button" onClick={() => game.go('senjata')}>
      <img src={`/senjata/${weapon}.webp`} alt="" />
      <span>
        <b>{WEAPONS[weapon].label}</b>
        <small>Ganti senjata</small>
      </span>
    </button>
  )
}

/** Pilihan lapangan dan aturan laga di bagian bawah layar. */
export default function MatchDock({ onChange, readOnly = false, children }) {
  const arena = useGameState((state) => state.arena)
  const mode = useGameState((state) => state.mode)
  const teamSize = useGameState((state) => state.teamSize)
  const difficulty = useGameState((state) => state.difficulty)
  const choose = (key) => (value) => onChange(key, value)

  if (readOnly) {
    return (
      <div className="dock dock-info">
        <div className="dock-photo" style={{ backgroundImage: `url(/arena/${arena}.jpg)` }} />
        <div>
          <p className="dock-title">{ARENAS[arena].label}</p>
          <p className="dock-note">{ARENAS[arena].note}</p>
          <p className="dock-note">
            {TEAM_SIZES[teamSize].label}, {GAME_MODES[mode].label.toLowerCase()}, AI {DIFFICULTIES[difficulty].label.toLowerCase()}
          </p>
        </div>
        <div className="dock-action">
          {mode === 'senjata' && <WeaponButton />}
          {children}
        </div>
      </div>
    )
  }
  return (
    <div className="dock">
      <ArenaPicker value={arena} onChange={choose('arena')} />
      <p className="dock-note">{ARENAS[arena].note}</p>
      <div className="dock-rules">
        <OptionGroup label="Mode" options={GAME_MODES} value={mode} onChange={choose('mode')} />
        <OptionGroup label="Format" options={TEAM_SIZES} value={teamSize} onChange={choose('teamSize')} />
        <OptionGroup label="AI" options={DIFFICULTIES} value={difficulty} onChange={choose('difficulty')} />
        {mode === 'senjata' && <WeaponButton />}
      </div>
      <div className="dock-action">{children}</div>
    </div>
  )
}
