// Aksi yang datang sesaat sebelum robot siap tetap dijalankan.
const ACT_BUFFER = 0.25
const AWAY_AFTER = 1.5

/** Robot yang dikendalikan orang lain lewat jaringan. */
export class Pilots {
  seats = new Map()

  clear() {
    this.seats.clear()
  }

  has(robot) {
    return this.seats.has(robot)
  }

  add(robot) {
    this.seats.set(robot, { tick: 0, age: 0, held: { x: 0, z: 0, sprint: false, face: null, fire: null }, acts: [] })
    robot.plan = null
  }

  remove(robot) {
    this.seats.delete(robot)
    robot.thinkIn = 0
  }

  /** Perintah yang ditahan: arah, sprint, dan tembakan. Paket lama yang datang terlambat diabaikan. */
  setHeld(robot, tick, held) {
    const seat = this.seats.get(robot)
    if (!seat || tick <= seat.tick) return
    Object.assign(seat, { tick, age: 0, held })
  }

  /** Aksi sekali tekan: tendang, operan, tackle, skill, dash, ganti senjata. */
  act(robot, act) {
    this.seats.get(robot)?.acts.push({ ...act, wait: ACT_BUFFER })
  }

  /** Pemain yang tidak mengirim apa pun, misalnya tabnya tertutup, digantikan AI sampai kembali. */
  isAway(robot, dt) {
    const seat = this.seats.get(robot)
    seat.age += dt
    return seat.age > AWAY_AFTER
  }

  drive(robot, dt) {
    const seat = this.seats.get(robot)
    const { command } = robot
    // Jika koneksi terputus sebentar, robot berhenti dan tidak terus berlari.
    const isStale = seat.age > 0.6
    Object.assign(command, isStale ? { x: 0, z: 0, sprint: false, face: null, fire: null } : seat.held)
    Object.assign(command, { kick: null, pass: null, tackle: false, skill: false, dash: false, weapon: null })

    const busy = robot.action || robot.stagger > 0 || robot.offline > 0
    seat.acts = seat.acts.filter((act) => {
      act.wait -= dt
      const needsFree = act.kick || act.pass || act.tackle
      if (needsFree && busy) return act.wait > 0
      const { kick, pass, tackle, skill, dash, weapon } = act
      if (kick) command.kick = kick
      if (pass) command.pass = {}
      if (tackle) command.tackle = true
      if (skill) command.skill = true
      if (dash) command.dash = true
      if (weapon) command.weapon = weapon
      return false
    })
  }

  /** Urutan input yang sudah tercermin pada posisi robot, untuk koreksi di sisi pemain. */
  ackOf(robot, stepTime) {
    const seat = this.seats.get(robot)
    return seat ? seat.tick + Math.min(60, Math.round(seat.age / stepTime)) : 0
  }
}
