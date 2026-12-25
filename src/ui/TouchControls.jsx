import { useEffect, useRef, useState } from 'react'
import { FOLLOW_CAMERA } from '../config/camera'
import { SKILLS, WEAPONS } from '../config/weapons'
import { game } from '../match/game'
import { useGameState } from '../match/useGameState'
import ActionIcon from './ActionIcon'

const STICK_RADIUS = 48

/** Setiap kontrol melacak pointerId sendiri, jadi beberapa jari bisa dipakai bersamaan. */
function Joystick() {
  const knob = useRef(null)
  const pointer = useRef(null)

  const move = (event) => {
    if (pointer.current !== event.pointerId) return
    const bounds = event.currentTarget.getBoundingClientRect()
    let x = (event.clientX - bounds.left - bounds.width / 2) / STICK_RADIUS
    let y = (event.clientY - bounds.top - bounds.height / 2) / STICK_RADIUS
    const length = Math.hypot(x, y)
    if (length > 1) {
      x /= length
      y /= length
    }
    knob.current.style.transform = `translate(${x * STICK_RADIUS}px, ${y * STICK_RADIUS}px)`
    game.input.setStick(x, -y)
  }
  const start = (event) => {
    if (pointer.current !== null) return
    pointer.current = event.pointerId
    event.currentTarget.setPointerCapture(event.pointerId)
    move(event)
  }
  const end = (event) => {
    if (pointer.current !== event.pointerId) return
    pointer.current = null
    knob.current.style.transform = ''
    game.input.setStick(0, 0)
  }

  return (
    <div className="joystick" onPointerDown={start} onPointerMove={move} onPointerUp={end} onPointerCancel={end}>
      <div className="joystick-base">
        <div ref={knob} className="joystick-knob" />
      </div>
    </div>
  )
}

function LookArea() {
  const pointer = useRef(null)
  const last = useRef({ x: 0, y: 0 })

  const start = (event) => {
    if (pointer.current !== null) return
    pointer.current = event.pointerId
    last.current = { x: event.clientX, y: event.clientY }
    event.currentTarget.setPointerCapture(event.pointerId)
  }
  const move = (event) => {
    if (pointer.current !== event.pointerId) return
    game.look(event.clientX - last.current.x, event.clientY - last.current.y, FOLLOW_CAMERA.touchSensitivity)
    last.current = { x: event.clientX, y: event.clientY }
  }
  const end = (event) => {
    if (pointer.current === event.pointerId) pointer.current = null
  }
  return <div className="look-area" onPointerDown={start} onPointerMove={move} onPointerUp={end} onPointerCancel={end} />
}

/** Energi, peluru, dan bola berubah tiap frame, jadi ditulis langsung ke DOM. */
function useLiveButtons() {
  const parts = useRef({})
  useEffect(() => {
    let frame
    const update = () => {
      const { trigger, skill, weapon, ammo } = parts.current
      const robot = game.sim?.controlled
      if (robot) {
        const hasBall = game.sim.owner === robot
        if (trigger) trigger.dataset.ball = hasBall
        if (skill) {
          const { cost } = SKILLS[hasBall ? 'petir' : 'perisai']
          skill.dataset.ball = hasBall
          skill.dataset.ready = robot.thunder > 0 || robot.energy >= cost
          skill.style.setProperty('--fill', Math.min(1, robot.energy / cost))
        }
        if (weapon) {
          const { magazine, reload } = WEAPONS[robot.weapon]
          const left = robot.ammo[robot.weapon]
          weapon.style.setProperty('--fill', robot.reload > 0 ? 1 - robot.reload / reload : left / magazine)
          ammo.textContent = robot.reload > 0 ? 'Mengisi' : `${left}/${magazine}`
        }
      }
      frame = requestAnimationFrame(update)
    }
    frame = requestAnimationFrame(update)
    return () => cancelAnimationFrame(frame)
  }, [])
  return (name) => (element) => {
    parts.current[name] = element
  }
}

function ActionButton({ action, place, live, children }) {
  const start = (event) => {
    event.currentTarget.setPointerCapture(event.pointerId)
    game.input.press(action)
  }
  const end = () => game.input.release(action)
  return (
    <button ref={live} type="button" className={`action action-${place}`} onPointerDown={start} onPointerUp={end} onPointerCancel={end}>
      {children}
    </button>
  )
}

/** Tombol yang fungsinya berubah saat membawa bola. Keduanya digambar, CSS memilih salah satu. */
function Swap({ free, ball }) {
  return [
    [free, 'when-free'],
    [ball, 'when-ball'],
  ].map(([[icon, label], when]) => (
    <span key={when} className={when}>
      <ActionIcon name={icon} />
      {label}
    </span>
  ))
}

function SprintButton() {
  const [active, setActive] = useState(false)
  const phase = useGameState((state) => state.phase)

  useEffect(() => {
    game.input.setSprint(active)
  }, [active, phase])

  return (
    <button type="button" className="action action-sprint" aria-pressed={active} onPointerDown={() => setActive(!active)}>
      <ActionIcon name="sprint" />
      Sprint
    </button>
  )
}

export default function TouchControls() {
  const hasWeapons = useGameState((state) => state.mode === 'senjata')
  const isOnline = useGameState((state) => Boolean(state.online))
  const weapon = useGameState((state) => state.weapon)
  const live = useLiveButtons()
  // Tekan lama tidak boleh memunculkan menu konteks browser.
  return (
    <div className="touch-controls" onContextMenu={(event) => event.preventDefault()}>
      <LookArea />
      <Joystick />
      <div className="action-pad">
        <ActionButton action={hasWeapons ? 'trigger' : 'kick'} place="main" live={live('trigger')}>
          {hasWeapons ? <Swap free={['tembak', 'Tembak']} ball={['tendang', 'Tendang']} /> : <Swap free={['tendang', 'Tendang']} ball={['tendang', 'Tendang']} />}
        </ActionButton>
        <ActionButton action="pass" place="pass">
          <ActionIcon name="oper" />
          Oper
        </ActionButton>
        <ActionButton action="tackle" place="tackle">
          <ActionIcon name="tackle" />
          Tackle
        </ActionButton>
        {!isOnline && (
          <ActionButton action="switch" place="switch">
            <ActionIcon name="ganti" />
            Ganti
          </ActionButton>
        )}
        <SprintButton />
        {hasWeapons && (
          <>
            <ActionButton action="skill" place="skill" live={live('skill')}>
              <Swap free={['perisai', 'Perisai']} ball={['petir', 'Petir']} />
            </ActionButton>
            <ActionButton action="dash" place="dash">
              <ActionIcon name="dash" />
              Dash
            </ActionButton>
            <button ref={live('weapon')} type="button" className="action action-weapon" aria-label="Ganti senjata" onPointerDown={() => game.cycleWeapon(1)}>
              <ActionIcon name={weapon} />
              <span ref={live('ammo')} />
            </button>
          </>
        )}
      </div>
    </div>
  )
}
