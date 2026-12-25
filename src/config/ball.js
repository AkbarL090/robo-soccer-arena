export const BALL = {
  radius: 0.15,
  mass: 0.43,
  restitution: 0.6,
  friction: 0.7,
  maxSpeed: 22,
  linearDamping: 0.45,
  angularDamping: 0.45,
  // Bola didorong mendekati titik di depan kaki, tidak ditempelkan.
  control: {
    reach: 0.85,
    holdDistance: 0.52,
    sprintHoldDistance: 0.72,
    loseDistance: 1.3,
    maxHeight: 0.7,
    maxCatchSpeed: 9,
    maxPassCatchSpeed: 16,
    gain: 13,
    maxAcceleration: 90,
    contestTime: 0.3,
  },
}
