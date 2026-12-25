import { useEffect, useRef } from 'react'
import { TEAMS } from '../config/teams'
import { game } from '../match/game'
import { formatClock } from '../match/math'
import { useGameState } from '../match/useGameState'
import Caption from './Caption'
import CombatHud from './CombatHud'
import EmoteButton from './EmoteButton'
import Radar from './Radar'

function ScoreBoard() {
  const score = useGameState((state) => state.score)
  const seconds = useGameState((state) => state.seconds)
  return (
    <div className="scoreboard">
      <span className="team team-a">{TEAMS.A.name}</span>
      <span className="score">{score.A}</span>
      <span className="clock" data-ending={seconds <= 20}>
        {formatClock(seconds)}
      </span>
      <span className="score">{score.B}</span>
      <span className="team team-b">{TEAMS.B.name}</span>
    </div>
  )
}

/** Stamina dan tenaga berubah setiap frame, jadi ditulis langsung ke DOM. */
function PlayerStatus() {
  const number = useGameState((state) => state.controlledNumber)
  const team = useGameState((state) => state.controlledTeam)
  const stamina = useRef(null)
  const power = useRef(null)
  const powerTrack = useRef(null)

  useEffect(() => {
    let frame
    const update = () => {
      const robot = game.sim?.controlled
      if (robot) {
        stamina.current.style.transform = `scaleX(${robot.stamina})`
        stamina.current.dataset.empty = robot.exhausted
        power.current.style.transform = `scaleX(${robot.charge})`
        powerTrack.current.style.opacity = robot.charge > 0 ? 1 : 0
      }
      frame = requestAnimationFrame(update)
    }
    frame = requestAnimationFrame(update)
    return () => cancelAnimationFrame(frame)
  }, [])

  return (
    <>
      <div className="player-status" data-team={team}>
        <span className="player-number">{number}</span>
        <div>
          <span className="status-label">{TEAMS[team].robots[number - 1]}{number === 1 && ', kiper'}</span>
          <div className="bar">
            <div ref={stamina} className="bar-fill" />
          </div>
        </div>
      </div>
      <div ref={powerTrack} className="power">
        <div ref={power} className="power-fill" />
      </div>
    </>
  )
}

/** Panah ke arah bola saat bola berada di luar layar. */
function BallArrow() {
  const arrow = useRef(null)

  useEffect(() => {
    let frame
    const update = () => {
      const { visible, x, y, angle } = game.ballHint
      const { style } = arrow.current
      style.opacity = visible ? 1 : 0
      if (visible) {
        style.left = `${50 + x * 50}%`
        style.top = `${50 - y * 50}%`
        style.transform = `translate(-50%, -50%) rotate(${angle}rad)`
      }
      frame = requestAnimationFrame(update)
    }
    frame = requestAnimationFrame(update)
    return () => cancelAnimationFrame(frame)
  }, [])

  return (
    <svg ref={arrow} className="ball-arrow" viewBox="-20 -24 40 48" aria-hidden="true">
      <path d="M0 -22L12 -6H-12Z" />
      <circle cy="8" r="9" />
    </svg>
  )
}

function ReplayTag() {
  return (
    <div className="replay-tag">
      <p>Tayangan ulang</p>
      <button type="button" onClick={() => game.endReplay()}>
        Lewati
      </button>
    </div>
  )
}

function Announcement() {
  const phase = useGameState((state) => state.phase)
  const countdown = useGameState((state) => state.countdown)
  const lastScorer = useGameState((state) => state.lastScorer)
  if (phase === 'countdown') return <p className="announcement countdown">{Math.max(1, countdown)}</p>
  if (phase === 'goal') {
    return (
      <p className={`announcement goal goal-${lastScorer.toLowerCase()}`} role="status">
        Gol! <span>{TEAMS[lastScorer].name}</span>
      </p>
    )
  }
  return null
}

export default function Hud({ touch }) {
  const replaying = useGameState((state) => state.replaying)
  const mode = useGameState((state) => state.mode)
  return (
    <div className="hud" data-touch={touch} data-mode={mode}>
      <ScoreBoard />
      <Caption />
      <button type="button" className="pause-button" aria-label="Jeda" onClick={() => game.pause()}>
        <span />
        <span />
      </button>
      {replaying ? (
        <ReplayTag />
      ) : (
        <>
          <PlayerStatus />
          <Radar />
          {touch && <EmoteButton />}
          <BallArrow />
          {mode === 'senjata' && <CombatHud touch={touch} />}
          <Announcement />
        </>
      )}
    </div>
  )
}
