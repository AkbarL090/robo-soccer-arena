import { REPLAY } from '../config/match'
import { clamp, lerp } from './math'

const snapshotRobot = ({ x, z, vx, vz, facing, stagger, action, offline, shield, weapon, battery, aimTime }) => ({
  x, z, vx, vz, facing, stagger, offline, shield, weapon, battery, aimTime,
  action: action && { type: action.type, time: action.time, power: action.power, side: action.side, height: action.height },
})

/** Menyimpan beberapa detik terakhir pertandingan. */
export class ReplayRecorder {
  frames = []
  elapsed = 0
  afterGoal = null

  clear() {
    this.frames = []
    this.elapsed = 0
    this.afterGoal = null
  }

  markGoal() {
    this.afterGoal = 0
  }

  capture(sim, dt) {
    if (sim.phase !== 'playing' && this.afterGoal === null) return
    if (this.afterGoal !== null) {
      this.afterGoal += dt
      if (this.afterGoal > REPLAY.afterGoal) return
    }
    this.elapsed += dt
    if (this.elapsed < REPLAY.frameTime) return
    this.elapsed -= REPLAY.frameTime
    const { x, y, z, rotation } = sim.ball
    this.frames.push({
      robots: sim.robots.map(snapshotRobot),
      ball: { x, y, z, rotation, charged: sim.ball.charged },
      shots: sim.combat.projectiles.map((shot) => ({ ...shot })),
    })
    const limit = Math.ceil((REPLAY.beforeGoal + REPLAY.afterGoal) / REPLAY.frameTime)
    if (this.frames.length > limit) this.frames.shift()
  }
}

/** Memutar rekaman. `stage` berbentuk seperti simulasi, sehingga tampilan bisa memakainya langsung. */
export class ReplayPlayer {
  time = 0

  constructor(frames, sim) {
    this.frames = frames
    this.duration = (frames.length - 1) * REPLAY.frameTime
    this.stage = {
      isReplay: true,
      phase: 'playing',
      score: sim.score,
      controlled: null,
      owner: null,
      goalSide: Math.sign(sim.ball.x) || 1,
      robots: sim.robots.map(({ team, slot, role, direction, skin, finish }) => ({ team, slot, role, direction, skin, finish, charge: 0, previous: {} })),
      ball: { previous: {} },
      combat: { projectiles: [] },
      hasWeapons: sim.hasWeapons,
    }
    this.show()
  }

  /** Mengembalikan true jika rekaman sudah habis. */
  advance(dt) {
    this.time += dt * REPLAY.speed
    this.show()
    return this.time >= this.duration
  }

  show() {
    const { frames, stage } = this
    const place = clamp(this.time / REPLAY.frameTime, 0, frames.length - 1)
    const from = frames[Math.floor(place)]
    const to = frames[Math.min(frames.length - 1, Math.floor(place) + 1)]
    const t = place % 1
    stage.robots.forEach((robot, index) => {
      const a = from.robots[index]
      const b = to.robots[index]
      robot.x = lerp(a.x, b.x, t)
      robot.z = lerp(a.z, b.z, t)
      robot.facing = lerp(a.facing, b.facing, t)
      robot.vx = a.vx
      robot.vz = a.vz
      robot.stagger = a.stagger
      robot.action = a.action
      Object.assign(robot, { offline: a.offline, shield: a.shield, weapon: a.weapon, battery: a.battery, aimTime: a.aimTime })
      Object.assign(robot.previous, { x: robot.x, z: robot.z, facing: robot.facing })
    })
    const { ball } = stage
    for (const axis of ['x', 'y', 'z']) ball[axis] = ball.previous[axis] = lerp(from.ball[axis], to.ball[axis], t)
    ball.rotation = from.ball.rotation
    ball.charged = from.ball.charged
    stage.combat.projectiles = from.shots
  }
}
