import { useCallback, useEffect, useRef } from 'react'
import { game } from '../match/game'
import { useGameState } from '../match/useGameState'
import CollectionScreen from './menu/CollectionScreen'
import FullscreenButton from './FullscreenButton'
import HomeScreen from './menu/HomeScreen'
import MatchScreen from './menu/MatchScreen'
import OnlineScreen from './menu/OnlineScreen'
import NowPlaying from './menu/NowPlaying'
import WeaponScreen from './menu/WeaponScreen'
import SettingsScreen from './menu/SettingsScreen'
import TitleScreen from './menu/TitleScreen'
import { useArrowFocus } from './menu/useArrowFocus'
import './menu/menu.css'

const SCREENS = {
  tanding: { title: 'Siapkan laga', Screen: MatchScreen },
  bareng: { title: 'Main bareng', Screen: OnlineScreen },
  senjata: { title: 'Pilih senjata', Screen: WeaponScreen },
  koleksi: { title: 'Koleksi', Screen: CollectionScreen },
  atur: { title: 'Pengaturan', Screen: SettingsScreen },
}

/** Bunyi menu dipasang sekali untuk semua tombol. */
function useMenuSounds(root) {
  useEffect(() => {
    const element = root.current
    let last = null
    const move = ({ target }) => {
      const button = target.closest('button')
      if (!button || button === last) return
      last = button
      game.audio.playSample('pindah', { volume: 0.35 })
    }
    const press = ({ target }) => {
      const button = target.closest('button')
      if (button) game.audio.playSample(button.classList.contains('back-button') ? 'kembali' : 'pilih', { volume: 0.45 })
    }
    element.addEventListener('pointerover', move)
    element.addEventListener('focusin', move)
    element.addEventListener('click', press)
    return () => {
      element.removeEventListener('pointerover', move)
      element.removeEventListener('focusin', move)
      element.removeEventListener('click', press)
    }
  }, [root])
}

function SoundButton() {
  const sound = useGameState((state) => state.sound)
  const isOn = sound !== 'mati'
  return (
    <button type="button" className="sound-button" aria-pressed={isOn} onClick={() => game.setOption('sound', isOn ? 'mati' : 'penuh')}>
      Suara {isOn ? 'nyala' : 'mati'}
    </button>
  )
}

export default function MainMenu({ graphics, touch }) {
  const isTitle = useGameState((state) => state.screen === 'judul')
  return isTitle ? <TitleScreen touch={touch} /> : <Menu graphics={graphics} touch={touch} />
}

function Menu({ graphics, touch }) {
  const root = useRef(null)
  const screen = useGameState((state) => state.screen)
  const inRoom = useGameState((state) => Boolean(state.online))
  const current = SCREENS[screen]
  const goBack = useCallback(() => {
    if (inRoom && screen === 'bareng') game.online.leave()
    else if (screen === 'senjata') game.closeWeapons()
    else game.go('beranda')
  }, [inRoom, screen])
  useArrowFocus(root, current ? goBack : null)
  useMenuSounds(root)

  return (
    <section ref={root} className="menu" data-screen={screen}>
      <header className="menu-bar">
        {current ? (
          <>
            <button type="button" className="back-button" onClick={goBack}>
              {inRoom && screen === 'bareng' ? 'Keluar ruang' : 'Kembali'}
            </button>
            <h1>{current.title}</h1>
          </>
        ) : (
          <h1 className="wordmark">
            Robo Soccer <span>Arena</span>
          </h1>
        )}
        <div className="menu-tools">
          <NowPlaying />
          {touch && <FullscreenButton className="sound-button" />}
          <SoundButton />
        </div>
      </header>
      {current ? <current.Screen graphics={graphics} touch={touch} /> : <HomeScreen graphics={graphics} />}
    </section>
  )
}
