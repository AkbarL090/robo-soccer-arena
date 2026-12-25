export const CAMERA = {
  near: 0.1,
  // Langit arena terbuka berjari-jari 130 m dari tengah lapangan.
  far: 260,
  minFov: 36,
  maxFov: 78,
}

/** Kamera orang ketiga. Sudut dalam radian. */
export const FOLLOW_CAMERA = {
  fov: 58,
  distance: 6.6,
  targetHeight: 1.15,
  pitch: 0.38,
  minPitch: 0.12,
  maxPitch: 1.05,
  // Kamera digeser sedikit ke arah bola supaya bola tetap terlihat.
  ballPull: 0.22,
  maxBallPull: 1.6,
  // Mode senjata: kamera bergeser ke bahu, supaya crosshair tidak tertutup badan robot.
  shoulder: { side: 0.95, up: 0.55, maxBallPull: 0.5, minPitch: -0.12, pitch: 0.26 },
  // Setelah pemain berhenti memutar kamera, arah pandang kembali ke permainan.
  recenterDelay: 1.6,
  recenterRate: 1.1,
  followRate: 9,
  mouseSensitivity: 0.0024,
  touchSensitivity: 0.0062,
}

/** Kamera dari mata robot. */
export const EYE_CAMERA = { fov: 74, height: 1.42, forward: 0.14, minPitch: -0.75, maxPitch: 1.1, pitch: 0.1 }

/** Kamera samping seperti siaran TV. Arah gerak tetap sama sepanjang laga. */
export const BROADCAST_CAMERA = {
  fov: 40,
  height: 10.5,
  z: 19.5,
  maxX: 9,
  followRate: 3,
}

/** Kamera tayangan ulang, rendah di sisi gawang tempat gol terjadi. */
export const REPLAY_CAMERA = {
  fov: 44,
  height: 1.7,
  fromGoalLine: 4.5,
  z: 7.6,
  followRate: 7,
}

/** Lensa melebar saat sprint, dan getaran saat benturan keras. */
export const CAMERA_FEEL = {
  sprintFov: 5,
  fovRate: 5,
  shakeDistance: 0.32,
}

/** Kamera menu menyorot barisan kedua tim. Tiap layar menu punya jarak sendiri. */
export const MENU_CAMERA = {
  minFov: 30,
  maxFov: 62,
  lineHeight: 1.6,
  // Setengah lebar barisan yang harus selalu terlihat, dalam meter.
  shots: {
    judul: { position: [0, 0.95, 5.4], target: [0, 1.02, 0], halfWidth: 2.7 },
    beranda: { position: [0, 1.25, 8.6], target: [0, 0.42, 0], halfWidth: 3.6 },
    tanding: { position: [0, 1.5, 10.5], target: [0, 0.2, 0], halfWidth: 5.2 },
    bareng: { position: [0, 1.5, 10.5], target: [0, 0.2, 0], halfWidth: 5.2 },
    // `beside`: subjeknya digeser ke tengah ruang kosong di kiri panel.
    koleksi: { position: [-0.95, 1.2, 5.9], target: [-0.95, 0.82, 0.75], fov: 31, beside: true },
    'koleksi-bola': { position: [0, 0.6, 3.7], target: [0, 0.3, 1.5], fov: 34, beside: true },
    senjata: { position: [0, 1.2, 8.4], target: [0, 1.04, 4.6], fov: 27, beside: true },
    'gacha-siap': { position: [-5, 1.75, 6.4], target: [-0.35, 0.72, 2.7], fov: 40, beside: true },
    'gacha-tendang': { position: [-3.4, 1.5, 7], target: [0.1, 0.62, 2.7], fov: 36 },
    'gacha-hasil': { position: [0.3, 1.25, 6.9], target: [1.15, 0.9, 2.7], fov: 31, beside: true },
    atur: { position: [-3.4, 1.35, 6.2], target: [-1.6, 0.85, 0], halfWidth: 2.4 },
  },
  swayAngle: 0.045,
  swaySpeed: 0.22,
  moveRate: 3.2,
}

export const CAMERA_MODES = {
  ikuti: { label: 'Belakang' },
  mata: { label: 'Mata robot' },
  siaran: { label: 'Siaran' },
}
