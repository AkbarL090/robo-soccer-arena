import { EMOTES } from '../config/cosmetics'
import { clamp } from '../match/math'

const TURN = Math.PI * 2
const smooth = (t) => t * t * (3 - 2 * t)
const ramp = (time, from, to) => smooth(clamp((time - from) / (to - from), 0, 1))
/** Gerak patah-patah: diam di setiap posisi, lalu pindah cepat. */
const stepped = (time) => Math.floor(time) + ramp(time % 1, 0, 0.22)

const stand = (pose, bend = 0.25) => {
  pose.hipLX = pose.hipRX = -bend / 2
  pose.kneeL = pose.kneeR = bend
  pose.hipLZ = 0.07
  pose.hipRZ = -0.07
}

const POSES = {
  lambai(pose, t) {
    stand(pose, 0.15)
    pose.armRX = -2.75
    pose.armRZ = -0.35 + Math.sin(t * 11) * 0.38
    pose.elbowR = -0.25
    pose.armLX = -0.1
    pose.armLZ = 0.2
    pose.elbowL = -0.5
    pose.headX = -0.12
    pose.chestZ = 0.07
  },
  hormat(pose, t) {
    stand(pose, 0.1)
    const bow = ramp(t, 0.1, 0.6) * (1 - ramp(t, 1.3, 1.8))
    pose.chestX = bow * 0.95
    pose.headX = bow * 0.35
    pose.armRX = -0.2 - bow * 1.1
    pose.elbowR = -bow * 1.7
    pose.armLX = bow * 0.5
    pose.armLZ = 0.15 + bow * 0.75
  },
  otot(pose, t) {
    const squeeze = 0.5 + Math.sin(t * 9) * 0.5
    stand(pose, 0.35 + squeeze * 0.1)
    pose.armLZ = 1.45
    pose.armRZ = -1.45
    // Lengan diputar pada porosnya, supaya siku menekuk ke atas.
    pose.armLX = pose.armRX = -1.5
    pose.elbowL = pose.elbowR = -1.75 - squeeze * 0.35
    pose.chestX = -0.12
    pose.chestY = Math.sin(t * 2.4) * 0.45
    pose.headY = Math.sin(t * 2.4) * 0.4
  },
  tepuk(pose, t) {
    stand(pose, 0.2)
    const open = Math.abs(Math.cos(t * 7.5))
    pose.armLX = pose.armRX = -1.25
    pose.elbowL = pose.elbowR = -0.45
    pose.armLZ = -0.42 + open * 0.55
    pose.armRZ = 0.42 - open * 0.55
    pose.headX = Math.sin(t * 7.5) * 0.06
  },
  koplo(pose, t) {
    const beat = t * TURN * 1.15
    const sway = Math.sin(beat)
    stand(pose, 0.55 + Math.abs(sway) * 0.25)
    pose.roll = sway * 0.13
    pose.chestZ = -sway * 0.3
    pose.chestY = Math.sin(beat / 2) * 0.35
    pose.hipLZ = 0.12 - sway * 0.13
    pose.hipRZ = -0.12 - sway * 0.13
    pose.kneeL += Math.max(0, sway) * 0.35
    pose.kneeR += Math.max(0, -sway) * 0.35
    // Jempol bergantian ke depan.
    pose.armRX = -1.25 + sway * 0.35
    pose.armLX = -1.25 - sway * 0.35
    pose.elbowR = -0.9 - sway * 0.4
    pose.elbowL = -0.9 + sway * 0.4
    pose.armLZ = 0.28
    pose.armRZ = -0.28
    pose.headY = -sway * 0.25
  },
  pesawat(pose, t) {
    const bank = Math.sin(t * 3.4)
    stand(pose, 0.5)
    pose.lean = 0.22
    pose.chestX = 0.35
    pose.headX = -0.45
    pose.roll = bank * 0.3
    pose.armLZ = 1.5
    pose.armRZ = -1.5
    pose.spin = Math.sin(t * 1.7) * 0.7
  },
  kaku(pose, t) {
    const beat = stepped(t * 2.6)
    const side = Math.cos(beat * Math.PI)
    stand(pose, 0.2)
    pose.chestY = side * 0.5
    pose.headY = -side * 0.7
    pose.armLZ = 1.45
    pose.armRZ = -1.45
    // Satu lengan naik, satu turun, siku selalu siku-siku.
    pose.armLX = side > 0 ? -1.5 * side : 0
    pose.armRX = side < 0 ? 1.5 * side : 0
    pose.elbowL = pose.elbowR = -1.5
    pose.chestZ = side * 0.08
    pose.kneeL += (side + 1) * 0.12
    pose.kneeR += (1 - side) * 0.12
  },
  gasing(pose, t) {
    const turns = 5
    const full = EMOTES.gasing.duration
    pose.spin = smooth(clamp(t / full, 0, 1)) * TURN * turns
    const fast = ramp(t, 0.2, 0.7) * (1 - ramp(t, full - 0.7, full - 0.2))
    stand(pose, 0.3 + (1 - fast) * 0.3)
    pose.armLX = pose.armRX = -2.9 * fast
    pose.armLZ = 0.1 + (1 - fast) * 0.9
    pose.armRZ = -0.1 - (1 - fast) * 0.9
    pose.elbowL = pose.elbowR = -0.2
    pose.hipRX = -0.15 - fast * 0.75
    pose.kneeR = 0.3 + fast * 1.4
  },
  pushup(pose, t) {
    const down = ramp(t, 0, 0.45) * (1 - ramp(t, 3.9, 4.35))
    const press = down * (0.5 - Math.cos(Math.max(0, t - 0.5) * TURN * 1.45) * 0.5) * (t > 0.5 && t < 3.95 ? 1 : 0)
    pose.flip = down * (1.36 + press * 0.1)
    pose.lift = -down * (0.38 + press * 0.13)
    pose.armLX = pose.armRX = -down * (1.42 - press * 0.75)
    pose.elbowL = pose.elbowR = -down * (0.05 + press * 1.35)
    pose.armLZ = down * 0.12
    pose.armRZ = -down * 0.12
    pose.headX = -down * 0.45
    pose.footX = down * 1.1
  },
  salto(pose, t) {
    const crouch = ramp(t, 0, 0.28) * (1 - ramp(t, 0.28, 0.42)) + ramp(t, 1, 1.1) * (1 - ramp(t, 1.15, 1.4))
    const air = clamp((t - 0.36) / 0.68, 0, 1)
    const tuck = Math.sin(air * Math.PI)
    pose.flip = -smooth(air) * TURN
    pose.lift = tuck * 0.95
    pose.kneeL = pose.kneeR = 0.15 + crouch * 1.3 + tuck * 1.5
    pose.hipLX = pose.hipRX = -0.08 - crouch * 0.75 - tuck * 1.2
    pose.chestX = crouch * 0.4 + tuck * 0.3
    pose.armLX = pose.armRX = crouch * 0.9 - (1 - crouch) * (t > 0.3 ? 2.5 - tuck * 1.4 : 0)
    pose.armLZ = 0.25
    pose.armRZ = -0.25
  },
}

const scratch = {}

/** Menimpa pose dengan gerakan emote, halus di awal dan akhir. */
export function applyEmote(pose, { id, time }) {
  const { duration } = EMOTES[id]
  const weight = Math.min(ramp(time, 0, 0.18), 1 - ramp(time, duration - 0.22, duration))
  for (const key in pose) scratch[key] = 0
  POSES[id](scratch, time)
  for (const key in pose) {
    // Putaran penuh tidak dicampur, karena akan terlihat berputar balik.
    pose[key] = key === 'spin' || key === 'flip' ? scratch[key] : pose[key] + (scratch[key] - pose[key]) * weight
  }
}

// ---------- Kapan emote berjalan ----------

const STILL_SPEED = 1.3
const WAIT = 0.9

export const startEmote = (robot, id) => {
  robot.emote = { id, time: 0, wait: WAIT }
}

/** Emote menunggu robot berhenti sebentar, dan batal begitu robot bergerak atau diganggu. */
export function advanceEmotes(robots, dt) {
  for (const robot of robots) {
    const { emote } = robot
    if (!emote) continue
    const isBusy = robot.action || robot.stagger > 0 || robot.offline > 0 || robot.aimTime > 0
    if (isBusy || Math.hypot(robot.vx, robot.vz) > STILL_SPEED) {
      emote.wait -= dt
      if (emote.time > 0 || emote.wait <= 0) robot.emote = null
      continue
    }
    emote.time += dt
    if (emote.time >= EMOTES[emote.id].duration) robot.emote = null
  }
}
