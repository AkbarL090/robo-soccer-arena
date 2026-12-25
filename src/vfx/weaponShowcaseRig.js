import { MENU_CAMERA } from '../config/camera'
import { WeaponModel, weaponExtent } from '../robot/weaponModel'

// Panjang senjata di layar dalam meter. Senjata pendek tidak dibesarkan berlebihan.
const LENGTH = 1.12
const MAX_SCALE = 1.7

/** Senjata pilihan yang melayang di depan kamera, di layar senjata dan tab motif. */
export class WeaponShowcaseRig {
  model = new WeaponModel()

  constructor() {
    this.model.mesh.visible = false
  }

  get mesh() {
    return this.model.mesh
  }

  update({ store, preview, calm }, time) {
    const { screen, phase, weapon, collection } = store.get()
    const isMotif = screen === 'koleksi' && preview?.kind === 'senjata'
    this.mesh.visible = phase === 'menu' && (screen === 'senjata' || isMotif)
    if (!this.mesh.visible) return
    this.model.show(weapon, isMotif ? preview.id : collection.equipped.senjata)
    const angle = Math.PI / 2 + (calm.matches ? 0.25 : Math.sin(time * 0.55) * 0.5)
    const { length, middle } = weaponExtent(weapon)
    const scale = Math.min(MAX_SCALE, LENGTH / length)
    const [x, y, z] = MENU_CAMERA.shots.senjata.target
    this.mesh.scale.setScalar(scale)
    this.mesh.rotation.y = angle
    this.mesh.position.set(x - Math.sin(angle) * middle * scale, y + Math.sin(time * 1.3) * 0.015, z - Math.cos(angle) * middle * scale)
  }
}
