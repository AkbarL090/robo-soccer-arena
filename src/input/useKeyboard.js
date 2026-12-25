import { useEffect } from 'react'
import { SOUND_LEVELS } from '../config/audio'
import { game } from '../match/game'

const MOVE_KEYS = {
  KeyW: 'up', ArrowUp: 'up',
  KeyS: 'down', ArrowDown: 'down',
  KeyA: 'left', ArrowLeft: 'left',
  KeyD: 'right', ArrowRight: 'right',
}
const ACTION_KEYS = { Space: 'kick', KeyE: 'pass', KeyQ: 'switch', KeyF: 'tackle', KeyR: 'skill', KeyC: 'dash' }
const EMOTE_KEYS = { KeyT: 0, KeyG: 1, KeyB: 2 }
const WEAPON_KEYS = { Digit1: 'pulsa', Digit2: 'dorong', Digit3: 'magnet' }
const SKIP_KEYS = ['Space', 'Enter', 'KeyE', 'KeyF', 'KeyQ']
const SPRINT_KEYS = ['ShiftLeft', 'ShiftRight']

/** Memakai kode tombol fisik, sehingga posisi WASD sama di semua tata letak keyboard. */
export function useKeyboard() {
  useEffect(() => {
    const handle = (event) => {
      const { phase, paused, sound, replaying } = game.store.get()
      const pressed = event.type === 'keydown'
      if (event.code === 'Escape' && pressed && !event.repeat) {
        if (paused) game.setPaused(false)
        else game.pause()
        return
      }
      if (event.code === 'KeyM' && pressed && !event.repeat) {
        const levels = Object.keys(SOUND_LEVELS)
        game.setOption('sound', levels[(levels.indexOf(sound) + 1) % levels.length])
        return
      }
      if (paused || phase === 'menu' || phase === 'finished') return
      // Biarkan pintasan browser seperti Ctrl+R tetap bekerja.
      if (event.ctrlKey || event.metaKey || event.altKey) return

      if (replaying) {
        if (pressed && !event.repeat && SKIP_KEYS.includes(event.code)) game.endReplay()
        event.preventDefault()
        return
      }

      const { input } = game
      if (MOVE_KEYS[event.code]) input.setKey(MOVE_KEYS[event.code], pressed)
      else if (SPRINT_KEYS.includes(event.code)) input.setSprint(pressed)
      else if (WEAPON_KEYS[event.code]) {
        if (pressed) input.selectWeapon(WEAPON_KEYS[event.code])
      } else if (event.code in EMOTE_KEYS) {
        if (pressed && !event.repeat) game.emote(EMOTE_KEYS[event.code])
      } else if (ACTION_KEYS[event.code]) {
        if (!event.repeat) {
          if (pressed) input.press(ACTION_KEYS[event.code])
          else input.release(ACTION_KEYS[event.code])
        }
      } else return
      event.preventDefault()
    }
    // Tanpa ini, robot terus berlari jika jendela kehilangan fokus saat tombol ditekan.
    const handleBlur = () => game.input.reset()
    const handleVisibility = () => {
      if (document.hidden) game.pause()
    }

    window.addEventListener('keydown', handle)
    window.addEventListener('keyup', handle)
    window.addEventListener('blur', handleBlur)
    document.addEventListener('visibilitychange', handleVisibility)
    return () => {
      window.removeEventListener('keydown', handle)
      window.removeEventListener('keyup', handle)
      window.removeEventListener('blur', handleBlur)
      document.removeEventListener('visibilitychange', handleVisibility)
    }
  }, [])
}
