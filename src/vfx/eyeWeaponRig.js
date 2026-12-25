import { Group, Vector3 } from 'three'
import { WEAPONS } from '../config/weapons'
import { clamp, lerp } from '../match/math'
import { WeaponModel } from '../robot/weaponModel'

const REST = new Vector3(0.15, -0.17, -0.5)
const SIZE = 0.72

/** Senjata yang terlihat di depan kamera pada mode mata robot. */
export class EyeWeaponRig {
  group = new Group()
  model = new WeaponModel()
  kickback = 0
  lowered = 0

  constructor() {
    this.group.add(this.model.mesh)
    this.model.mesh.position.copy(REST)
    this.model.mesh.rotation.y = Math.PI
    this.model.mesh.scale.setScalar(SIZE)
    this.group.renderOrder = 5
  }

  update(camera, { sim, isFirstPerson, viewDelta, clock }) {
    const robot = sim?.controlled
    this.group.visible = Boolean(isFirstPerson && sim.hasWeapons && robot)
    if (!this.group.visible) return
    this.model.show(robot.weapon, robot.finish)
    const { interval } = WEAPONS[robot.weapon]
    const fired = robot.aimTime > 0 && robot.fireIn > interval * 0.6
    this.kickback = lerp(this.kickback, fired ? 1 : 0, clamp(viewDelta * 22, 0, 1))
    // Turun saat membawa bola atau mengisi ulang, karena tidak bisa menembak.
    const down = sim.owner === robot || robot.reload > 0 ? 1 : 0
    this.lowered = lerp(this.lowered, down, clamp(viewDelta * 9, 0, 1))
    const speed = Math.hypot(robot.vx, robot.vz)
    const { position, rotation } = this.model.mesh
    position.set(
      REST.x + Math.sin(clock * 9) * 0.006 * Math.min(speed, 3),
      REST.y - this.lowered * 0.16 + Math.abs(Math.cos(clock * 9)) * 0.006 * Math.min(speed, 3),
      REST.z + this.kickback * 0.07,
    )
    rotation.x = -this.lowered * 0.6 + this.kickback * 0.08
    this.group.position.copy(camera.position)
    this.group.quaternion.copy(camera.quaternion)
  }
}
