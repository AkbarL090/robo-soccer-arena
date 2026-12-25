import { WEAPON_IDS } from '../config/weapons'

const ACTIONS = ['kick', 'pass', 'tackle', 'save']
const TEAMS = ['A', 'B']
const TAU = Math.PI * 2
const MAX_BYTES = 1600
// Peluru tercepat 60 m/s. Skala ini memuat sampai 65 m/s.
const SHOT_SPEED = 500
const MAX_SHOTS = 48

const wrapAngle = (angle) => angle - TAU * Math.round(angle / TAU)

/** Penulis biner kecil. Angka pecahan disimpan sebagai bilangan bulat berskala. */
class Writer {
  constructor() {
    this.view = new DataView(new ArrayBuffer(MAX_BYTES))
    this.at = 0
  }
  u8(value, scale = 1) {
    this.view.setUint8(this.at, Math.min(255, Math.max(0, Math.round(value * scale))))
    this.at += 1
  }
  i16(value, scale = 1000) {
    this.view.setInt16(this.at, Math.min(32767, Math.max(-32767, Math.round(value * scale))))
    this.at += 2
  }
  u32(value) {
    this.view.setUint32(this.at, value)
    this.at += 4
  }
  f32(value) {
    this.view.setFloat32(this.at, value)
    this.at += 4
  }
  angle(value) {
    this.i16(wrapAngle(value), 10000)
  }
  bytes() {
    return new Uint8Array(this.view.buffer, 0, this.at)
  }
}

class Reader {
  constructor(bytes) {
    this.view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
    this.at = 0
  }
  u8(scale = 1) {
    return this.view.getUint8(this.at++) / scale
  }
  i16(scale = 1000) {
    this.at += 2
    return this.view.getInt16(this.at - 2) / scale
  }
  u32() {
    this.at += 4
    return this.view.getUint32(this.at - 4)
  }
  f32() {
    this.at += 4
    return this.view.getFloat32(this.at - 4)
  }
  angle() {
    return this.i16(10000)
  }
}

const indexOf = (robots, robot) => robots.indexOf(robot) + 1

function writeRobot(out, robot, ack) {
  out.u32(ack)
  out.i16(robot.x)
  out.i16(robot.z)
  out.i16(robot.vx)
  out.i16(robot.vz)
  out.angle(robot.facing)
  out.u8((robot.exhausted ? 1 : 0) | (robot.sprinting ? 2 : 0))
  out.u8(robot.stamina, 255)
  out.u8(robot.battery, 2)
  out.u8(robot.energy, 2)
  out.u8(robot.stagger, 100)
  out.u8(robot.recovery, 100)
  out.u8(robot.offline, 50)
  out.u8(robot.shield, 50)
  out.u8(robot.thunder, 30)
  out.u8(robot.dash, 200)
  out.u8(robot.reload, 50)
  out.u8(robot.fireIn, 200)
  out.u8(robot.aimTime, 200)
  out.angle(robot.aimFacing)
  out.u8(WEAPON_IDS.indexOf(robot.weapon))
  out.u8(robot.ammo[robot.weapon])
  const { action } = robot
  out.u8(action ? ACTIONS.indexOf(action.type) + 1 : 0)
  if (!action) return
  out.u8(action.time, 100)
  out.u8(action.power ?? 0, 255)
  out.u8((action.side ?? 0) + 1)
  out.u8(action.height ?? 0, 100)
}

function readRobot(input) {
  const ack = input.u32()
  const [x, z, vx, vz] = [input.i16(), input.i16(), input.i16(), input.i16()]
  const facing = input.angle()
  const flags = input.u8()
  const robot = {
    ack, x, z, vx, vz, facing,
    exhausted: Boolean(flags & 1),
    sprinting: Boolean(flags & 2),
    stamina: input.u8(255),
    battery: input.u8(2),
    energy: input.u8(2),
    stagger: input.u8(100),
    recovery: input.u8(100),
    offline: input.u8(50),
    shield: input.u8(50),
    thunder: input.u8(30),
    dash: input.u8(200),
    reload: input.u8(50),
    fireIn: input.u8(200),
    aimTime: input.u8(200),
    aimFacing: input.angle(),
    weapon: WEAPON_IDS[input.u8()] ?? WEAPON_IDS[0],
    ammoLeft: input.u8(),
    action: null,
  }
  const type = input.u8()
  if (type) robot.action = { type: ACTIONS[type - 1], time: input.u8(100), power: input.u8(255), side: input.u8() - 1, height: input.u8(100) }
  return robot
}

/** Keadaan pertandingan pada satu saat, sekitar 400 byte untuk 5 lawan 5. */
export function encodeSnapshot(sim, time, stepTime) {
  const out = new Writer()
  const { ball, robots } = sim
  out.f32(time)
  out.i16(sim.timeLeft, 100)
  out.i16(sim.phaseTime, 1000)
  out.u8(indexOf(robots, sim.owner))
  for (const key of ['x', 'y', 'z', 'vx', 'vy', 'vz']) out.i16(ball[key])
  for (const key of ['x', 'y', 'z', 'w']) out.i16(ball.rotation[key], 32000)
  out.u8(Math.max(0, ball.charged), 100)
  out.u8(ball.charged > 0 ? indexOf(robots, ball.chargedBy) : 0)
  out.u8(robots.length)
  for (const robot of robots) writeRobot(out, robot, sim.pilots.ackOf(robot, stepTime))
  const shots = sim.combat.projectiles.slice(-MAX_SHOTS)
  out.u8(shots.length)
  for (const shot of shots) {
    out.u8(WEAPON_IDS.indexOf(shot.weapon))
    out.u8(indexOf(robots, shot.robot))
    for (const key of ['x', 'y', 'z', 'vx', 'vy', 'vz']) out.i16(shot[key], key[0] === 'v' ? SHOT_SPEED : 1000)
    out.u8(shot.life, 100)
  }
  return out.bytes()
}

export function decodeSnapshot(bytes) {
  const input = new Reader(bytes)
  const snapshot = { time: input.f32(), timeLeft: input.i16(100), phaseTime: input.i16(1000), owner: input.u8() - 1 }
  const ball = {}
  for (const key of ['x', 'y', 'z', 'vx', 'vy', 'vz']) ball[key] = input.i16()
  ball.rotation = {}
  for (const key of ['x', 'y', 'z', 'w']) ball.rotation[key] = input.i16(32000)
  ball.charged = input.u8(100)
  ball.chargedBy = input.u8() - 1
  snapshot.ball = ball
  snapshot.robots = Array.from({ length: input.u8() }, () => readRobot(input))
  snapshot.shots = Array.from({ length: input.u8() }, () => {
    const shot = { weapon: WEAPON_IDS[input.u8()], robot: input.u8() - 1 }
    for (const key of ['x', 'y', 'z', 'vx', 'vy', 'vz']) shot[key] = input.i16(key[0] === 'v' ? SHOT_SPEED : 1000)
    shot.life = input.u8(100)
    return shot
  })
  return snapshot
}

/** Perintah yang ditahan pemain: arah, sprint, arah hadap, dan titik bidik. */
export function encodeInput(tick, { x, z, sprint, face, fire }) {
  const out = new Writer()
  out.u32(tick)
  out.i16(x, 10000)
  out.i16(z, 10000)
  out.u8((sprint ? 1 : 0) | (face === null ? 0 : 2) | (fire ? 4 : 0))
  out.angle(face ?? 0)
  for (const axis of ['x', 'y', 'z']) out.i16(fire?.[axis] ?? 0)
  return out.bytes()
}

export function decodeInput(bytes) {
  const input = new Reader(bytes)
  const tick = input.u32()
  const x = input.i16(10000)
  const z = input.i16(10000)
  const flags = input.u8()
  const face = input.angle()
  const fire = { x: input.i16(), y: input.i16(), z: input.i16() }
  return { tick, held: { x, z, sprint: Boolean(flags & 1), face: flags & 2 ? face : null, fire: flags & 4 ? fire : null } }
}

// ---------- Kejadian (tendangan, gol, tembakan) dikirim sebagai JSON ----------

const ROBOT_KEYS = ['robot', 'source', 'victim']
const round = (value) => {
  if (typeof value === 'number') return Math.round(value * 100) / 100
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, round(item)]))
  return value
}

export function packEvent(event) {
  const packed = {}
  for (const [key, value] of Object.entries(event)) packed[key] = ROBOT_KEYS.includes(key) ? (value?.id ?? null) : round(value)
  return packed
}

export function unpackEvent(packed, sim) {
  const event = { ...packed }
  for (const key of ROBOT_KEYS) if (key in event) event[key] = sim.robotById(event[key])
  return event
}

export const isTeam = (team) => TEAMS.includes(team)

// Firebase hanya menyimpan teks, jadi data biner dikirim sebagai base64.
export const toBase64 = (bytes) => btoa(String.fromCharCode(...bytes))
export const fromBase64 = (text) => Uint8Array.from(atob(text), (char) => char.charCodeAt(0))
