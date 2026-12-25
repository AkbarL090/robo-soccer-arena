/** Adegan membuka peti: robot menendang bola ke peti. Jarak dalam meter, waktu dalam detik. */
export const GACHA_SCENE = {
  z: 2.7,
  // Robot berlari kecil dari `from` ke `kick`, lalu menendang bola di `ball`.
  runner: { from: -3.1, kick: -1.95, speed: 2.3 },
  ball: -1.45,
  chest: { x: 1.15, turn: -0.62, width: 1, depth: 0.74, height: 0.56, lid: 0.2 },
  flight: 0.4,
  flightLift: 0.75,
  // Setelah terbentur, peti berguncang sekali untuk Biasa sampai empat kali untuk Legendaris.
  calm: 0.32,
  shake: 0.44,
  lidTime: 0.38,
  rise: 0.75,
}
