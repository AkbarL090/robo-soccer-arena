import { TEAMS } from '../../config/teams'
import { HOME_WEAPONS, WEAPONS } from '../../config/weapons'
import { game } from '../../match/game'
import { useGameState } from '../../match/useGameState'
import MatchDock from './MatchDock'
import TeamSheet from './TeamSheet'

const changeOption = (key, value) => game.setOption(key, value)

export default function MatchScreen() {
  const ready = useGameState((state) => state.ready)
  const mode = useGameState((state) => state.mode)
  const weapon = useGameState((state) => state.weapon)
  const teamSize = Number(useGameState((state) => state.teamSize))
  const rows = (team) =>
    TEAMS[team].robots.slice(0, teamSize).map((name, slot) => ({
      number: slot + 1,
      name,
      note: slot === 0 ? 'Kiper' : mode === 'senjata' ? WEAPONS[team === 'A' && slot === 1 ? weapon : HOME_WEAPONS[team][slot]].label : 'Lapangan',
    }))

  return (
    <div className="match-setup">
      <TeamSheet team="A" rows={rows('A')} />
      <TeamSheet team="B" rows={rows('B')} />
      <MatchDock onChange={changeOption}>
        <button type="button" className="primary" disabled={!ready} onClick={() => game.start()}>
          {ready ? 'Kick-off' : 'Menyiapkan arena…'}
        </button>
      </MatchDock>
    </div>
  )
}
