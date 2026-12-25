import { useEffect } from 'react'
import { FOLLOW_CAMERA } from '../config/camera'
import { game } from '../match/game'

const isPlaying = () => {
  const { phase, paused } = game.store.get()
  return !paused && phase !== 'menu' && phase !== 'finished'
}
// Mode siaran tidak memakai mouse untuk kamera, tetapi kliknya tetap menembak.
const isLive = () => isPlaying() && game.store.get().cameraMode !== 'siaran'
const BUTTONS = { 0: 'trigger', 2: 'skill' }

/** Mouse mengarahkan kamera, menembak, dan memakai skill. Klik arena untuk mengunci pointer. */
export function useMouseLook(surface) {
  useEffect(() => {
    const element = surface.current
    let dragging = false
    let wasLocked = false

    const handleDown = (event) => {
      if (event.pointerType !== 'mouse' || !isPlaying()) return
      const locked = document.pointerLockElement === element
      // Klik pertama hanya mengunci mouse, supaya tidak langsung menembak.
      if (locked || !isLive()) {
        if (BUTTONS[event.button]) game.input.press(BUTTONS[event.button])
        return
      }
      dragging = true
      // Browser bisa menolak, misalnya sesaat setelah Esc. Menggeser tetap berfungsi.
      Promise.resolve(element.requestPointerLock?.()).catch(() => {})
    }
    const handleMove = (event) => {
      if (event.pointerType !== 'mouse' || !isLive()) return
      if (dragging || document.pointerLockElement === element) {
        game.look(event.movementX, event.movementY, FOLLOW_CAMERA.mouseSensitivity)
      }
    }
    const handleUp = (event) => {
      dragging = false
      if (event.pointerType === 'mouse' && BUTTONS[event.button]) game.input.release(BUTTONS[event.button])
    }
    const handleWheel = (event) => {
      if (isPlaying()) game.cycleWeapon(Math.sign(event.deltaY))
    }
    const handleMenu = (event) => event.preventDefault()
    const handleLockChange = () => {
      const locked = document.pointerLockElement === element
      // Esc melepas kunci tanpa mengirim keydown, jadi jeda dipicu dari sini.
      if (wasLocked && !locked) game.pause()
      wasLocked = locked
      game.view.locked = locked
    }
    const release = game.store.subscribe(() => {
      if (!isLive() && document.pointerLockElement === element) document.exitPointerLock()
    })

    element.addEventListener('pointerdown', handleDown)
    element.addEventListener('wheel', handleWheel, { passive: true })
    element.addEventListener('contextmenu', handleMenu)
    window.addEventListener('pointermove', handleMove)
    window.addEventListener('pointerup', handleUp)
    document.addEventListener('pointerlockchange', handleLockChange)
    return () => {
      release()
      element.removeEventListener('pointerdown', handleDown)
      element.removeEventListener('wheel', handleWheel)
      element.removeEventListener('contextmenu', handleMenu)
      window.removeEventListener('pointermove', handleMove)
      window.removeEventListener('pointerup', handleUp)
      document.removeEventListener('pointerlockchange', handleLockChange)
    }
  }, [surface])
}
