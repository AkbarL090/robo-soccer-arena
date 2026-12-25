import { ACTIONS, ROBOT } from '../config/robot'
import { BATTERY } from '../config/weapons'
import { clamp, lerp } from '../match/math'
import { applyEmote } from './emotes'
import { LEG } from './robotModel'

const smooth = (t) => t * t * (3 - 2 * t)
const ramp = (time, from, to) => smooth(clamp((time - from) / (to - from), 0, 1))
/** Naik sampai puncak lalu turun lagi. */
const pulse = (time, start, peak, end) => ramp(time, start, peak) * (1 - ramp(time, peak, end))

// Panjang satu siklus dua langkah, supaya kaki tidak terlihat meluncur.
const strideLength = (swing) => 4 * (LEG.thigh + LEG.shin) * Math.sin(swing)

export const createPose = () => ({
  lift: 0, lean: 0, roll: 0,
  // Putaran seluruh badan dan telapak kaki, hanya dipakai emote.
  spin: 0, flip: 0, footX: 0,
  chestX: 0, chestY: 0, chestZ: 0, headX: 0, headY: 0,
  armLX: 0, armLZ: 0, elbowL: 0, armRX: 0, armRZ: 0, elbowR: 0,
  hipLX: 0, hipLZ: 0, kneeL: 0, hipRX: 0, hipRZ: 0, kneeR: 0,
})

/** Kecepatan perubahan fase langkah untuk kecepatan tertentu. */
export function strideRate(speed) {
  const swing = swingFor(speed)
  return swing > 0.02 ? (speed / strideLength(swing)) * Math.PI * 2 : 0
}

const swingFor = (speed) => clamp(speed / ROBOT.walkSpeed, 0, 1) * 0.56 + clamp((speed - ROBOT.walkSpeed) / 2, 0, 1) * 0.26

function idle(pose, time) {
  const breathe = Math.sin(time * 1.8)
  pose.chestX = 0.05 + breathe * 0.012
  pose.headY = Math.sin(time * 0.5) * 0.14
  pose.armLX = pose.armRX = -0.12 + breathe * 0.02
  pose.armLZ = 0.16
  pose.armRZ = -0.16
  pose.elbowL = pose.elbowR = -0.55
  pose.hipLX = pose.hipRX = -0.2
  pose.kneeL = pose.kneeR = 0.4
  pose.hipLZ = 0.05
  pose.hipRZ = -0.05
}

/** forward dan side: arah gerak relatif terhadap badan, -1 sampai 1. */
function run(pose, phase, speed, forward, side) {
  const swing = swingFor(speed)
  const blend = clamp(speed / 1.2, 0, 1)
  const effort = clamp(speed / ROBOT.sprintSpeed, 0, 1)
  for (const [name, offset, sign] of [['L', 0, 1], ['R', Math.PI, -1]]) {
    const cycle = phase + offset
    const reach = Math.sin(cycle)
    // Lutut menekuk saat kaki terayun ke depan.
    const swinging = Math.max(0, Math.cos(cycle))
    pose[`hip${name}X`] = lerp(pose[`hip${name}X`], -reach * swing * forward - swinging * 0.3 * effort - 0.08, blend)
    pose[`hip${name}Z`] = lerp(pose[`hip${name}Z`], reach * swing * 0.6 * side + sign * 0.03, blend)
    pose[`knee${name}`] = lerp(pose[`knee${name}`], 0.18 + swinging * (0.5 + effort * 0.85), blend)
    pose[`arm${name}X`] = lerp(pose[`arm${name}X`], reach * swing * 1.1 * forward, blend)
    pose[`elbow${name}`] = lerp(pose[`elbow${name}`], -0.8 - effort * 0.6, blend)
  }
  pose.chestX = lerp(pose.chestX, (0.06 + effort * 0.17) * forward, blend)
  pose.chestY = Math.sin(phase) * 0.16 * forward * blend
  pose.chestZ = -side * 0.12 * blend
  pose.headY *= 1 - blend
  pose.headX = -pose.chestX * 0.7
}

function kick(pose, time, strength) {
  const { contact, duration } = ACTIONS.kick
  const back = pulse(time, 0, contact * 0.6, contact)
  const through = pulse(time, contact * 0.55, contact + 0.05, duration)
  pose.hipRX = lerp(pose.hipRX, 0, Math.max(back, through)) + back * 0.8 * strength - through * 1.25 * strength
  pose.kneeR = lerp(pose.kneeR, 0.1, through) + back * 1.2
  pose.hipLX = lerp(pose.hipLX, -0.15, through)
  pose.kneeL = lerp(pose.kneeL, 0.3, through)
  pose.chestX += -through * 0.22 * strength + back * 0.12
  pose.chestY += (back - through) * 0.4 * strength
  pose.armLX = lerp(pose.armLX, -0.9 * strength, through)
  pose.armRX = lerp(pose.armRX, 0.8 * strength, through)
  pose.armLZ += through * 0.4
}

function tackle(pose, time) {
  const { activeTo, duration } = ACTIONS.tackle
  const slide = ramp(time, 0, 0.09) * (1 - ramp(time, activeTo, duration))
  pose.lean -= slide * 0.42
  pose.hipRX = lerp(pose.hipRX, -1.15, slide)
  pose.kneeR = lerp(pose.kneeR, 0.12, slide)
  pose.hipLX = lerp(pose.hipLX, -0.75, slide)
  pose.kneeL = lerp(pose.kneeL, 1.9, slide)
  pose.chestX = lerp(pose.chestX, 0.35, slide)
  pose.armLX = lerp(pose.armLX, 0.7, slide)
  pose.armRX = lerp(pose.armRX, 0.5, slide)
  pose.armLZ += slide * 0.7
  pose.armRZ -= slide * 0.7
}

function save(pose, time, side, height) {
  const reach = pulse(time, 0, 0.1, ACTIONS.save.duration)
  const high = clamp(height / 1.2, 0, 1)
  pose.roll -= side * reach * 0.5
  pose.chestZ -= side * reach * 0.3
  const raise = 1.1 + high * 1.5
  pose.armLX = lerp(pose.armLX, -0.4, reach)
  pose.armRX = lerp(pose.armRX, -0.4, reach)
  pose.armLZ = lerp(pose.armLZ, side > 0 ? raise : raise * 0.6, reach)
  pose.armRZ = lerp(pose.armRZ, side > 0 ? -raise * 0.6 : -raise, reach)
  pose.elbowL = pose.elbowR = lerp(pose.elbowL, -0.1, reach)
  pose.hipLZ += reach * (side > 0 ? 0.55 : 0.15)
  pose.hipRZ -= reach * (side > 0 ? 0.15 : 0.55)
}

function stagger(pose, remaining, time) {
  const amount = clamp(remaining / ACTIONS.stagger.duration, 0, 1)
  pose.lean += amount * 0.28
  pose.roll += Math.sin(time * 17) * amount * 0.2
  pose.chestX += amount * 0.4
  pose.armLZ += amount * 0.9
  pose.armRZ -= amount * 0.9
  pose.kneeL += amount * 0.35
  pose.kneeR += amount * 0.5
}

/**
 * Senjata dipegang dengan dua tangan. Lengan kanan menyerong ke dalam dan dada berputar sebaliknya,
 * sehingga laras tetap lurus ke depan dan tangan kiri menjangkau bagian bawahnya.
 */
const CARRY = { armRX: -0.31, armRZ: 0.79, elbowR: -0.5, armLX: -0.75, armLZ: -0.35, elbowL: -0.05, chestY: -0.75 }
const AIM = { armRX: -0.57, armRZ: 0.8, elbowR: -0.79, armLX: -1.23, armLZ: -0.41, elbowL: -0.05, chestY: -0.53 }

/** Laras turun saat tidak menembak, dan sedikit mengayun mengikuti langkah. */
function carry(pose) {
  const sway = pose.chestY * 0.5
  Object.assign(pose, CARRY)
  pose.chestY += sway
}

/** Senjata terangkat sejajar dada, laras lurus ke arah bidikan walau badan condong saat berlari. */
function aim(pose) {
  Object.assign(pose, AIM)
  pose.armRX -= pose.chestX
  pose.armLX -= pose.chestX
}

/** Baterai habis: robot terkulai sampai sistemnya menyala lagi. */
function shutDown(pose, remaining) {
  const down = clamp((BATTERY.offlineTime - remaining) / 0.35, 0, 1) * clamp(remaining / 0.4, 0, 1)
  for (const key in pose) pose[key] *= 1 - down
  pose.chestX += down * 0.75
  pose.headX += down * 0.6
  pose.armLX += down * -0.75
  pose.armRX += down * -0.75
  pose.kneeL += down * 1.25
  pose.kneeR += down * 1.25
  pose.hipLX += down * -0.75
  pose.hipRX += down * -0.75
}

function celebrate(pose, time) {
  const hop = Math.abs(Math.sin(time * 6.5))
  pose.lift += hop * 0.16
  pose.armLX = pose.armRX = -2.7 + Math.sin(time * 13) * 0.18
  pose.armLZ = 0.35
  pose.armRZ = -0.35
  pose.elbowL = pose.elbowR = -0.35
  pose.chestX = -0.1
  pose.headX = -0.2
  pose.kneeL = pose.kneeR = 0.15 + (1 - hop) * 0.5
  pose.hipLX = pose.hipRX = -(0.08 + (1 - hop) * 0.25)
}

function dejected(pose) {
  pose.chestX = 0.3
  pose.headX = 0.45
  pose.headY = 0
  pose.armLX = pose.armRX = 0.05
  pose.elbowL = pose.elbowR = -0.15
}

/** Menyusun pose target dari keadaan robot. */
export function composePose(pose, { robot, time, phase, speed, forward, side, mood, isArmed }) {
  for (const key in pose) pose[key] = 0
  idle(pose, time + robot.slot * 1.7)
  if (speed > 0.05) run(pose, phase, speed, forward, side)
  if (isArmed) carry(pose)

  if (mood === 'menang') celebrate(pose, time + robot.slot * 0.3)
  else if (mood === 'kalah' && speed < 0.5) dejected(pose)

  // Ancang-ancang saat pemain menahan tombol tendang.
  if (robot.charge > 0) {
    pose.chestY += robot.charge * 0.35
    pose.armLX -= robot.charge * 0.5
  }
  const { action } = robot
  if (action?.type === 'kick') kick(pose, action.time, 0.75 + (action.power ?? 0.5) * 0.35)
  else if (action?.type === 'pass') kick(pose, action.time * (ACTIONS.kick.contact / ACTIONS.pass.contact), 0.55)
  else if (action?.type === 'tackle') tackle(pose, action.time)
  else if (action?.type === 'save') save(pose, action.time, action.side, action.height)
  else if (robot.aimTime > 0) aim(pose)
  if (robot.emote?.time > 0) applyEmote(pose, robot.emote)
  if (robot.stagger > 0) stagger(pose, robot.stagger, time)
  if (robot.offline > 0) shutDown(pose, robot.offline)
}

/** Seberapa jauh panggul turun agar kaki terendah tetap menyentuh lantai. */
const legLength = (hip, knee, spread) =>
  (LEG.thigh * Math.cos(hip) + LEG.shin * Math.cos(hip + knee)) * Math.cos(spread)

export function applyPose(pose, { bones, rootHeight }) {
  const left = legLength(pose.hipLX + pose.lean, pose.kneeL, pose.hipLZ)
  const right = legLength(pose.hipRX + pose.lean, pose.kneeR, pose.hipRZ)
  bones.root.position.y = rootHeight - (LEG.thigh + LEG.shin) + Math.max(left, right) + pose.lift
  bones.root.rotation.set(pose.lean + pose.flip, pose.spin, pose.roll)
  bones.chest.rotation.set(pose.chestX, pose.chestY, pose.chestZ)
  bones.head.rotation.set(pose.headX, pose.headY - pose.chestY * 0.8, 0)
  bones.armL.rotation.set(pose.armLX, 0, pose.armLZ)
  bones.armR.rotation.set(pose.armRX, 0, pose.armRZ)
  bones.forearmL.rotation.x = pose.elbowL
  bones.forearmR.rotation.x = pose.elbowR
  bones.thighL.rotation.set(pose.hipLX, 0, pose.hipLZ)
  bones.thighR.rotation.set(pose.hipRX, 0, pose.hipRZ)
  bones.shinL.rotation.x = pose.kneeL
  bones.shinR.rotation.x = pose.kneeR
  // Telapak kaki tetap rata, kecuali saat kaki terangkat jauh.
  bones.footL.rotation.x = clamp(-(pose.hipLX + pose.kneeL + pose.lean), -0.6, 0.6) + pose.footX
  bones.footR.rotation.x = clamp(-(pose.hipRX + pose.kneeR + pose.lean), -0.6, 0.6) + pose.footX
}
