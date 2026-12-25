export const MATCH = {
  duration: 180,
  countdown: 3,
  kickoffDelay: 1.6,
  goalPause: 2.6,
  stuckTime: 5,
  stuckRadius: 0.5,
}

// Posisi kickoff untuk tim yang menyerang ke X positif. Tim lain dicerminkan.
export const FORMATION = {
  kicking: [
    [-14.2, 0],
    [-0.62, 0],
    [-2.6, 4.6],
    [-3.4, -4.6],
    [-7.5, 0],
  ],
  waiting: [
    [-14.2, 0],
    [-4.2, -1],
    [-6, 3],
    [-5, -5],
    [-8.5, 1],
  ],
}

export const REPLAY = {
  beforeGoal: 2.6,
  afterGoal: 0.5,
  speed: 0.6,
  frameTime: 1 / 60,
}
