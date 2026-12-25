export const ROBOT = {
  height: 1.5,
  radius: 0.28,
  mass: 30,
  walkSpeed: 3.5,
  sprintSpeed: 5.5,
  acceleration: 22,
  turnRate: Math.PI * 3, // 540 derajat per detik
  dribbleTurnFactor: 0.75,
  dribbleSpeedFactor: 0.9,
  stamina: {
    drain: 1 / 4,
    recover: 1 / 6,
    // Setelah habis, sprint baru bisa dipakai lagi di atas nilai ini.
    resumeAt: 0.25,
  },
}

export const ACTIONS = {
  kick: {
    duration: 0.44,
    contact: 0.11,
    reach: 1.15,
    chargeTime: 0.8,
    minSpeed: 10,
    maxSpeed: 20,
    minLift: 0.8,
    maxLift: 4.2,
    assistAngle: 0.6,
    assistStrength: 0.75,
  },
  pass: { duration: 0.36, contact: 0.09, reach: 1.15, arriveSpeed: 4.5, minSpeed: 6.5, maxSpeed: 15, lead: 0.55 },
  tackle: {
    duration: 0.5,
    activeFrom: 0.04,
    activeTo: 0.3,
    lungeSpeed: 7,
    reach: 1.2,
    cooldown: 1.5,
    missRecovery: 0.45,
    knockSpeed: 4.5,
  },
  stagger: { duration: 0.75, speedFactor: 0.25 },
  save: { duration: 0.5, reach: 0.95, maxHeight: 1.7, minBallSpeed: 5, catchSpeed: 12, cooldown: 0.45 },
}
