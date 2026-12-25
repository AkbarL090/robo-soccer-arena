import { useEffect, useRef } from 'react'
import { FIELD } from '../config/field'
import { game } from '../match/game'
import { useGameState } from '../match/useGameState'

const UPDATE_INTERVAL = 66

/** Peta kecil, supaya posisi rekan dan bola di belakang kamera tetap diketahui. */
export default function Radar() {
  const dots = useRef([])
  const teamSize = Number(useGameState((state) => state.teamSize))
  const roster = ['a', 'b'].flatMap((team) => Array(teamSize).fill(team))
  const ball = useRef(null)
  const active = useRef(null)

  useEffect(() => {
    const move = (element, { x, z }) => element.setAttribute('transform', `translate(${x.toFixed(2)} ${z.toFixed(2)})`)
    const update = () => {
      const { stage: sim } = game
      if (!sim) return
      sim.robots.forEach((robot, index) => {
        const dot = dots.current[index]
        if (!dot) return
        move(dot, robot)
        dot.style.opacity = robot.offline > 0 ? 0.3 : 1
      })
      move(ball.current, sim.ball)
      if (sim.controlled) move(active.current, sim.controlled)
    }
    update()
    const timer = setInterval(update, UPDATE_INTERVAL)
    return () => clearInterval(timer)
  }, [])

  const { halfLength: X, halfWidth: Z, length, width, centerCircleRadius } = FIELD
  return (
    <svg className="radar" viewBox={`${-X - 1} ${-Z - 1} ${length + 2} ${width + 2}`} aria-hidden="true">
      <rect x={-X} y={-Z} width={length} height={width} className="radar-field" />
      <path d={`M0 ${-Z}V${Z}`} className="radar-line" />
      <circle r={centerCircleRadius} className="radar-line" />
      <circle ref={active} r="1.5" className="radar-active" />
      {roster.map((team, index) => (
        <circle
          key={index}
          ref={(element) => {
            dots.current[index] = element
          }}
          r="0.9"
          className={`radar-${team}`}
        />
      ))}
      <circle ref={ball} r="0.6" className="radar-ball" />
    </svg>
  )
}
