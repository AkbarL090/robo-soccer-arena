import { useEffect, useRef } from 'react'
import { SKILLS, WEAPONS, WEAPON_IDS } from '../config/weapons'
import { game } from '../match/game'
import { useGameState } from '../match/useGameState'

const MARK_TIME = 0.16

/** Crosshair, baterai, energi, dan peluru berubah tiap frame, jadi ditulis langsung ke DOM. */
function useLiveCombat() {
  const parts = useRef({})
  useEffect(() => {
    let frame
    const update = () => {
      const { crosshair, battery, energy, ammo, reload, hint } = parts.current
      const robot = game.sim?.controlled
      if (robot && crosshair) {
        const hasBall = game.sim.owner === robot
        const { hit, knockout } = game.marks
        crosshair.dataset.target = game.aim.onTarget
        crosshair.dataset.hit = game.clock - hit < MARK_TIME
        crosshair.dataset.knockout = game.clock - knockout < 0.45
        crosshair.dataset.ball = hasBall

        battery.style.transform = `scaleX(${robot.battery / 100})`
        battery.dataset.low = robot.battery < 30
        energy.style.transform = `scaleX(${robot.energy / 100})`

        // Di ponsel, peluru dan skill tampil di tombolnya.
        if (!ammo) {
          frame = requestAnimationFrame(update)
          return
        }
        const { magazine, reload: reloadTime } = WEAPONS[robot.weapon]
        ammo.textContent = robot.reload > 0 ? 'Mengisi' : `${robot.ammo[robot.weapon]} / ${magazine}`
        reload.style.transform = `scaleX(${robot.reload > 0 ? 1 - robot.reload / reloadTime : 1})`

        const skill = hasBall ? 'petir' : 'perisai'
        hint.textContent = robot.thunder > 0 ? 'Petir siap, tendang!' : SKILLS[skill].label
        hint.dataset.ready = robot.thunder > 0 || robot.energy >= SKILLS[skill].cost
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

function Feed() {
  const feed = useGameState((state) => state.feed)
  return (
    <ul className="feed" aria-label="Robot yang mati daya">
      {feed.map(({ id, by, team, name }) => (
        <li key={id} data-team={team}>
          {by && <b>{by}</b>} <span aria-label="mematikan">⚡</span> {name}
        </li>
      ))}
    </ul>
  )
}

export default function CombatHud({ touch }) {
  const live = useLiveCombat()
  const weapon = useGameState((state) => state.weapon)
  const cameraMode = useGameState((state) => state.cameraMode)

  return (
    <>
      <div ref={live('crosshair')} className="crosshair" hidden={cameraMode === 'siaran'}>
        <i />
        <i />
        <i />
        <i />
        <b>Bola</b>
      </div>
      <Feed />
      <div className="combat">
        <div className="combat-row">
          <span className="status-label">Baterai</span>
          <div className="bar">
            <div ref={live('battery')} className="bar-fill battery-fill" />
          </div>
        </div>
        <div className="combat-row">
          <span className="status-label">Energi</span>
          <div className="bar">
            <div ref={live('energy')} className="bar-fill energy-fill" />
          </div>
        </div>
        {!touch && <p ref={live('hint')} className="skill-hint" />}
      </div>
      {!touch && (
        <div className="weapons">
          <ol>
            {WEAPON_IDS.map((id, index) => (
              <li key={id} data-active={id === weapon}>
                <kbd>{index + 1}</kbd> {WEAPONS[id].label}
              </li>
            ))}
          </ol>
          <div className="ammo">
            <span ref={live('ammo')} className="ammo-count" />
            <div className="bar">
              <div ref={live('reload')} className="bar-fill" />
            </div>
          </div>
        </div>
      )}
    </>
  )
}
