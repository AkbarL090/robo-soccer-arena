import { useSyncExternalStore } from 'react'

const root = document.documentElement
/** Safari di iPhone tidak menyediakan layar penuh. Di sana game bisa ditambahkan ke layar utama. */
export const canFullscreen = Boolean(root.requestFullscreen)

/** Harus dipanggil dari ketukan pemain. Layar ikut dikunci mendatar jika perangkatnya bisa. */
export async function enterFullscreen() {
  if (!canFullscreen || document.fullscreenElement) return
  try {
    await root.requestFullscreen({ navigationUI: 'hide' })
    await window.screen.orientation?.lock?.('landscape')
  } catch {
    // Ditolak browser atau perangkat: game tetap berjalan di jendela biasa.
  }
}

export const toggleFullscreen = () => (document.fullscreenElement ? document.exitFullscreen() : enterFullscreen())

const subscribe = (listener) => {
  document.addEventListener('fullscreenchange', listener)
  return () => document.removeEventListener('fullscreenchange', listener)
}
export const useFullscreen = () => useSyncExternalStore(subscribe, () => Boolean(document.fullscreenElement))
