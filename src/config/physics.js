export const PHYSICS = {
  // 1/120, bukan 1/60: pada 1/60, bola 22 m/s bisa terjepit di pertemuan lantai dan dinding.
  timeStep: 1 / 120,
  // Di bawah 5 FPS permainan melambat, supaya perangkat tidak makin tertinggal.
  maxFrameTime: 0.2,
}
