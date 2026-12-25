import { CAMERA_MODES } from '../config/camera'
import { game } from '../match/game'
import { useGameState } from '../match/useGameState'
import OptionGroup from './OptionGroup'

/** Pilihan kamera, tersedia di menu utama dan saat jeda. */
export default function ViewSwitcher() {
  const mode = useGameState((state) => state.cameraMode)
  return (
    <OptionGroup
      label="Kamera"
      options={CAMERA_MODES}
      value={mode}
      onChange={(value) => game.setOption('cameraMode', value)}
    />
  )
}
