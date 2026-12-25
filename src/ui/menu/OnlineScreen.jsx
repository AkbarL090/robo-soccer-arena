import { useState } from 'react'
import { ONLINE } from '../../config/online'
import { TEAMS } from '../../config/teams'
import { game } from '../../match/game'
import { useGameState } from '../../match/useGameState'
import { cleanCode } from '../../net/Room'
import { assignSeats } from '../../net/seats'
import MatchDock from './MatchDock'
import MenuArt from './MenuArt'
import TeamSheet from './TeamSheet'

const invitedCode = cleanCode(new URLSearchParams(window.location.search).get('ruang') ?? '')
const LINK_NOTES = { host: 'Host', p2p: 'Langsung', relay: 'Lewat server' }

function JoinPanel() {
  const isReady = useGameState((state) => state.isOnlineReady)
  const isBusy = useGameState((state) => state.onlineBusy)
  const error = useGameState((state) => state.onlineError)
  const name = useGameState((state) => state.playerName)
  const [code, setCode] = useState(invitedCode)

  if (!isReady) {
    return (
      <div className="join">
        <h2>Main bareng belum disiapkan</h2>
        <p>
          Game ini memakai Firebase untuk mempertemukan pemain. Ikuti langkah di <b>docs/ONLINE.md</b>, lalu jalankan ulang <b>npm run dev</b>.
        </p>
      </div>
    )
  }
  const submit = (event) => {
    event.preventDefault()
    game.online.join(code)
  }
  return (
    <div className="join">
      <MenuArt kind="bareng" />
      <label className="field">
        <span>Namamu</span>
        <input value={name} maxLength={ONLINE.nameLength} placeholder="Pemain" autoComplete="off" onChange={(event) => game.online.setName(event.target.value)} />
      </label>
      <button type="button" className="primary" disabled={isBusy} onClick={() => game.online.create()}>
        {isBusy ? 'Menyambungkan…' : 'Buat ruang'}
      </button>
      <form className="join-form" onSubmit={submit}>
        <label className="field">
          <span>Punya kode dari teman?</span>
          <input
            className="code-input"
            value={code}
            maxLength={ONLINE.codeLength}
            placeholder="KODE"
            autoComplete="off"
            autoCapitalize="characters"
            onChange={(event) => setCode(cleanCode(event.target.value))}
          />
        </label>
        <button type="submit" disabled={isBusy || code.length < ONLINE.codeLength}>
          Gabung
        </button>
      </form>
      {error && (
        <p className="join-error" role="alert">
          {error}
        </p>
      )}
    </div>
  )
}

function CodeCard({ code }) {
  const [copied, setCopied] = useState(false)
  const copy = async () => {
    const link = `${window.location.origin}${window.location.pathname}?ruang=${code}`
    try {
      await navigator.clipboard.writeText(link)
      setCopied(true)
    } catch {
      setCopied(false)
    }
  }
  return (
    <div className="code-card">
      <span>Kode ruang</span>
      <strong>{code}</strong>
      <button type="button" onClick={copy}>
        {copied ? 'Tautan tersalin' : 'Salin tautan'}
      </button>
    </div>
  )
}

function Lobby({ room }) {
  const teamSize = Number(useGameState((state) => state.teamSize))
  const ready = useGameState((state) => state.ready)
  const { players, uid, isHost, code } = room
  const seats = assignSeats(players, teamSize)
  const owners = new Map([...seats].map(([owner, seat]) => [seat, players.find((player) => player.uid === owner)]))
  const me = players.find((player) => player.uid === uid)
  const connecting = players.filter((player) => !player.link).length

  const rows = (team) =>
    TEAMS[team].robots.slice(0, teamSize).map((robot, slot) => {
      const player = owners.get(`${team}${slot + 1}`)
      const kick =
        isHost && player && player.uid !== uid ? (
          <button type="button" className="kick-button" onClick={() => game.online.kick(player.uid)}>
            Keluarkan
          </button>
        ) : null
      return {
        number: slot + 1,
        name: player?.name ?? robot,
        note: kick ?? (player ? (LINK_NOTES[player.link] ?? 'Menyambung…') : slot === 0 ? 'AI, kiper' : 'AI'),
        isHuman: Boolean(player),
        isMe: player?.uid === uid,
      }
    })

  return (
    <div className="match-setup lobby">
      {['A', 'B'].map((team) => (
        <TeamSheet key={team} team={team} rows={rows(team)}>
          <button type="button" className="team-button" disabled={me?.team === team} onClick={() => game.online.setTeam(uid, team)}>
            {me?.team === team ? 'Timmu' : 'Pindah ke tim ini'}
          </button>
        </TeamSheet>
      ))}
      <CodeCard code={code} />
      <MatchDock readOnly={!isHost} onChange={(key, value) => game.online.changeSetting(key, value)}>
        {isHost ? (
          <button type="button" className="primary" disabled={!ready} onClick={() => game.start()}>
            Kick-off
          </button>
        ) : (
          <p className="waiting" role="status">
            {me?.link ? 'Menunggu host memulai' : 'Menyambungkan ke host…'}
          </p>
        )}
        {isHost && connecting > 0 && <p className="dock-note">{connecting} pemain masih menyambung</p>}
      </MatchDock>
    </div>
  )
}

export default function OnlineScreen() {
  const online = useGameState((state) => state.online)
  return online ? <Lobby room={online} /> : <JoinPanel />
}
