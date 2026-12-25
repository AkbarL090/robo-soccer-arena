import { Group, Mesh } from 'three'
import { createBallSkin } from '../ball/ballSkins'
import { GACHA_SCENE } from '../config/gachaScene'
import { RobotAnimator } from '../robot/RobotAnimator'
import { createRobotModel } from '../robot/robotModel'
import { WeaponModel, weaponExtent } from '../robot/weaponModel'
import { ChestModel } from './chestModel'

const { chest: CHEST, z } = GACHA_SCENE
const FIGURE_SCALE = 0.62
const BALL_SCALE = 2.3
const WEAPON_LENGTH = 1.05

/** Peti, dan hadiah yang naik keluar darinya: robot kecil atau bola besar. */
export class GachaRig {
  group = new Group()
  holder = new Group()
  ball = null
  ballId = null

  constructor(options) {
    this.chest = new ChestModel(options)
    this.animator = new RobotAnimator(createRobotModel({ team: 'A', number: 2, ...options }))
    this.weapon = new WeaponModel()
    // Dilihat dari samping.
    this.weapon.mesh.rotation.y = Math.PI / 2
    this.holder.add(this.animator.model.group, this.weapon.mesh)
    this.group.add(this.chest.group, this.holder, this.chest.burst)
  }

  update(game, camera) {
    const { gacha } = game
    if (!gacha) return
    const { time } = game.effects
    this.chest.update(gacha.chest, time, camera)
    const { rise, robot } = gacha.figure
    const { prize } = gacha
    this.holder.visible = rise > 0.01
    if (!this.holder.visible) {
      this.chest.burst.position.set(CHEST.x, CHEST.height, z)
      return
    }

    const isBall = prize.kind === 'bola'
    const isWeapon = prize.kind === 'senjata'
    const isFloating = isBall || isWeapon
    const { weapon } = game.store.get()
    const { length, middle } = weaponExtent(weapon)
    const top = CHEST.height + 0.12
    this.holder.position.set(CHEST.x, top + rise * (isFloating ? 0.62 : 0.16) - (1 - rise) * 0.6 + Math.sin(time * 2) * 0.025, z)
    this.holder.scale.setScalar(rise * (isBall ? BALL_SCALE : isWeapon ? WEAPON_LENGTH / length : FIGURE_SCALE))
    // Hadiah berputar sekali saat naik, lalu menghadap kamera dan bergoyang pelan.
    const toCamera = Math.atan2(camera.position.x - CHEST.x, camera.position.z - z)
    this.holder.rotation.y = toCamera + (1 - rise) * Math.PI * 2 + (isBall ? time * 0.8 : Math.sin(time * 0.9) * 0.45)
    this.chest.burst.position.set(CHEST.x, this.holder.position.y + (isFloating ? 0 : 0.45), z).lerp(camera.position, -0.06)

    const { group } = this.animator.model
    if (isBall) this.showBall(prize.id)
    else if (isWeapon) this.weapon.show(weapon, prize.id)
    else this.animator.update(robot, game)
    group.visible = !isFloating
    this.weapon.mesh.visible = isWeapon
    this.weapon.mesh.position.x = -middle
    if (this.ball) this.ball.visible = isBall
  }

  showBall(id) {
    if (this.ballId === id) return
    this.clearBall()
    this.ballId = id
    this.ballSkin = createBallSkin(id)
    this.ball = new Mesh(this.ballSkin.geometry, this.ballSkin.material)
    this.holder.add(this.ball)
  }

  clearBall() {
    if (!this.ball) return
    this.holder.remove(this.ball)
    this.ballSkin.dispose()
    this.ball = null
  }

  dispose() {
    this.clearBall()
    this.chest.dispose()
    this.animator.model.dispose()
  }
}
