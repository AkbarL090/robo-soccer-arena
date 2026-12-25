import { ACTIONS } from '../config/robot'
import { clamp } from '../match/math'

// Tombol yang ditekan sedikit terlalu cepat tetap dihitung.
const BUFFER_TIME = 0.2

/** Keadaan input dari keyboard dan sentuhan, tidak terikat pada React. */
export class PlayerInput {
  keys = { up: false, down: false, left: false, right: false }
  stick = { x: 0, y: 0 }
  sprint = false
  charging = false
  pending = null
  wantsSwitch = false
  trigger = null
  skill = false
  dash = false
  weapon = null

  reset() {
    this.keys = { up: false, down: false, left: false, right: false }
    this.stick = { x: 0, y: 0 }
    this.sprint = false
    this.charging = false
    this.pending = null
    this.wantsSwitch = false
    this.trigger = null
    this.skill = false
    this.dash = false
    this.weapon = null
  }

  setKey(direction, pressed) {
    this.keys[direction] = pressed
  }

  setStick(x, y) {
    this.stick = { x, y }
  }

  setSprint(active) {
    this.sprint = active
  }

  press(action) {
    if (action === 'kick') this.charging = true
    else if (action === 'skill') this.skill = true
    else if (action === 'dash') this.dash = true
    else if (action === 'trigger') this.trigger = 'baru'
    else if (action === 'switch') this.wantsSwitch = true
    else this.pending = { type: action, time: BUFFER_TIME }
  }

  selectWeapon(id) {
    this.weapon = id
  }

  release(action) {
    if (action === 'trigger') {
      const wasKick = this.trigger === 'tendang'
      this.trigger = null
      if (!wasKick) return
    }
    if ((action === 'kick' || action === 'trigger') && this.charging) {
      this.charging = false
      this.pending = { type: 'kick', time: BUFFER_TIME }
    }
  }

  /** Arah gerak: x ke kanan, y ke depan. */
  direction() {
    const { keys, stick } = this
    const x = clamp(stick.x + (keys.right ? 1 : 0) - (keys.left ? 1 : 0), -1, 1)
    const y = clamp(stick.y + (keys.up ? 1 : 0) - (keys.down ? 1 : 0), -1, 1)
    return { x, y }
  }

  /**
   * Satu tombol untuk menendang dan menembak. Fungsinya ditentukan saat ditekan,
   * supaya tembakan tidak berubah menjadi tendangan ketika bola tiba-tiba datang.
   */
  updateTrigger(sim, command, aim) {
    if (this.trigger === 'baru') {
      const kicks = !sim.hasWeapons || sim.owner === sim.controlled
      this.trigger = kicks ? 'tendang' : 'tembak'
      if (kicks) this.charging = true
    }
    if (this.trigger === 'tembak' && aim) command.fire = { ...aim.point }
  }

  /** Mengisi perintah pemain untuk satu langkah simulasi. */
  apply(sim, yaw, dt, { aim = null, faceView = false } = {}) {
    if (this.wantsSwitch) {
      this.wantsSwitch = false
      sim.switchPlayer()
    }
    const robot = sim.controlled
    const command = sim.playerCommand
    const { x, y } = this.direction()
    // Arah relatif terhadap kamera.
    command.x = Math.sin(yaw) * y - Math.cos(yaw) * x
    command.z = Math.cos(yaw) * y + Math.sin(yaw) * x
    command.sprint = this.sprint
    // Dari mata robot, badan selalu menghadap arah pandang dan bergerak menyamping.
    command.face = faceView ? yaw : null
    this.updateTrigger(sim, command, aim)
    Object.assign(command, { skill: this.skill, dash: this.dash, weapon: this.weapon })
    this.skill = this.dash = false
    this.weapon = null

    if (this.charging) robot.charge = Math.min(1, robot.charge + dt / ACTIONS.kick.chargeTime)
    this.applyPending(sim, robot, command, dt)
  }

  applyPending(sim, robot, command, dt) {
    const { pending } = this
    if (!pending) return
    pending.time -= dt
    const expired = pending.time <= 0
    const busy = robot.action || robot.stagger > 0
    const needsBall = pending.type === 'kick' || pending.type === 'pass'
    if (!expired && (busy || (needsBall && !sim.canReachBall(robot, ACTIONS.kick.reach)))) return

    this.pending = null
    if (pending.type === 'kick') {
      command.kick = { power: robot.charge }
      robot.charge = 0
    } else if (pending.type === 'pass') command.pass = {}
    else command.tackle = true
  }
}
