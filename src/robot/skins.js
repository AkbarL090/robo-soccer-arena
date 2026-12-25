/**
 * Tampilan setiap skin. Titik asal hiasan = posisi robot berdiri menghadap +Z, dalam meter,
 * sama seperti di robotModel.js. Warna di atas 1 terlihat menyala.
 */
const SIDES = [['L', 1], ['R', -1]]

/** Pita melingkar di lengan bawah, paha, dan tulang kering. */
function limbBands(b, color, { forearm = [], thigh = [], shin = [] }, height = 0.03) {
  for (const [side, s] of SIDES) {
    for (const y of forearm) b.block(`forearm${side}`, color, [0.085, height, 0.095], [s * 0.27, y, 0])
    for (const y of thigh) b.block(`thigh${side}`, color, [0.12, height, 0.14], [s * 0.115, y, 0.005])
    for (const y of shin) b.block(`shin${side}`, color, [0.105, height, 0.12], [s * 0.11, y, 0.008])
  }
}

/** Garis miring di dada bawah, seperti pita bahaya. */
function hazard(b, color, y = 0.955) {
  for (const x of [-0.105, -0.035, 0.035, 0.105]) b.block('chest', color, [0.03, 0.1, 0.012], [x, y, 0.094], [0, 0, 0.55])
}

/** Tambalan karat dan pelat pengganti yang warnanya beda sendiri. */
function rust(b) {
  const [orange, brown, steel] = ['#c4733a', '#4a271a', '#8d9296']
  for (const [x, y, size, color] of [[-0.12, 1.14, 0.07, brown], [0.115, 1.03, 0.1, orange], [0.13, 1.15, 0.05, steel], [-0.13, 1.0, 0.06, orange]]) {
    b.dot('chest', color, [size, size * 0.8, 0.012], [x, y, 0.104])
  }
  b.shell('chest', steel, [0.12, 0.08, 0.014], [0.07, 0.95, 0.094], 0.004)
  for (const x of [0.02, 0.12]) b.dot('chest', brown, [0.014, 0.014, 0.01], [x, 0.97, 0.103])
  b.dot('head', brown, [0.012, 0.09, 0.1], [-0.105, 1.39, 0.05])
  b.dot('head', orange, [0.09, 0.012, 0.08], [0.05, 1.445, 0.03])
  b.dot('thighL', brown, [0.07, 0.09, 0.012], [0.1, 0.65, 0.073])
  b.dot('thighR', orange, [0.08, 0.1, 0.012], [-0.12, 0.56, 0.073])
  b.dot('shinL', orange, [0.06, 0.08, 0.012], [0.12, 0.26, 0.066])
  b.shell('shinR', steel, [0.07, 0.06, 0.012], [-0.11, 0.3, 0.066], 0.004)
  b.dot('forearmL', brown, [0.05, 0.07, 0.012], [0.27, 0.85, 0.046])
  b.dot('forearmR', orange, [0.05, 0.09, 0.012], [-0.265, 0.82, 0.046])
}

function concrete(b) {
  const yellow = '#f2c21a'
  limbBands(b, yellow, { thigh: [0.66], shin: [0.32], forearm: [0.87] }, 0.035)
  b.block('chest', yellow, [0.365, 0.03, 0.215], [0, 1.165, 0])
  // Lubang baut di sudut pelat dada.
  for (const [x, y] of [[-0.14, 1.12], [0.14, 1.12], [-0.14, 1.0], [0.14, 1.0]]) b.dot('chest', '#4d5358', [0.026, 0.026, 0.014], [x, y, 0.106])
}

function teal(b) {
  const white = '#eef6f4'
  b.block('chest', white, [0.035, 0.24, 0.012], [0.12, 1.07, 0.104])
  b.block('chest', white, [0.014, 0.24, 0.012], [0.085, 1.07, 0.104])
  limbBands(b, white, { thigh: [0.68], shin: [0.33, 0.29] }, 0.018)
  b.block('head', white, [0.03, 0.012, 0.19], [0.05, 1.445, 0])
}

function digger(b) {
  const black = '#14161a'
  hazard(b, black)
  for (const [side, s] of SIDES) {
    for (const y of [0.55, 0.62, 0.69]) b.block(`thigh${side}`, black, [0.1, 0.022, 0.012], [s * 0.115, y, 0.072], [0, 0, 0.5])
    b.shell(`forearm${side}`, black, [0.095, 0.05, 0.105], [s * 0.27, 0.78, 0], 0.012)
  }
  // Lampu putar di kepala.
  b.strut('head', black, 0.04, 0.045, 0.025, [0.055, 1.455, -0.01])
  b.strut('head', [3.4, 1.35, 0.12], 0.028, 0.034, 0.055, [0.055, 1.49, -0.01])
}

function tiger(b) {
  const black = '#17120e'
  const cream = '#f3e3c4'
  b.shell('chest', cream, [0.2, 0.08, 0.02], [0, 0.955, 0.092], 0.008)
  for (const s of [1, -1]) {
    for (const [y, width] of [[1.17, 0.1], [1.12, 0.075], [1.02, 0.09]]) b.block('chest', black, [width, 0.02, 0.216], [s * (0.182 - width / 2), y, 0])
    b.cone('head', '#c98a35', 0.042, 0.085, [s * 0.075, 1.475, -0.01], [0, 0, -s * 0.2], 4)
    b.cone('head', cream, 0.024, 0.055, [s * 0.075, 1.468, 0.012], [0, 0, -s * 0.2], 4)
    b.block('head', black, [0.05, 0.012, 0.204], [s * 0.085, 1.41, 0])
  }
  for (const z of [0.05, -0.03]) b.block('head', black, [0.1, 0.014, 0.022], [0, 1.442, z])
  limbBands(b, black, { thigh: [0.7, 0.64, 0.56, 0.5], shin: [0.33, 0.27, 0.2], forearm: [0.89, 0.83, 0.77] }, 0.018)
}

/** Empat kelopak yang bertemu di tengah, motif dasar kawung. */
function kawungFlower(b, joint, [x, y, z], size, facing = 0) {
  const cream = '#ecd6a2'
  for (const [dx, dy, tilt] of [[1, 1, -0.785], [-1, 1, 0.785], [1, -1, 0.785], [-1, -1, -0.785]]) {
    const step = size * 0.36
    const at = facing ? [x, y + dy * step, z + dx * step] : [x + dx * step, y + dy * step, z]
    const petal = facing ? [0.012, size, size * 0.46] : [size * 0.46, size, 0.012]
    b.dot(joint, cream, petal, at, facing ? [-tilt, 0, 0] : [0, 0, tilt])
  }
}

function batik(b) {
  for (const x of [-0.115, 0.115]) for (const y of [1.14, 1.045]) kawungFlower(b, 'chest', [x, y, 0.105], 0.05)
  for (const x of [-0.07, 0, 0.07]) kawungFlower(b, 'chest', [x, 0.95, 0.097], 0.036)
  for (const [side, s] of SIDES) {
    for (const y of [0.67, 0.59, 0.51]) kawungFlower(b, `thigh${side}`, [s * 0.115, y, 0.073], 0.042)
    for (const y of [0.31, 0.23]) kawungFlower(b, `shin${side}`, [s * 0.11, y, 0.066], 0.04)
    for (const y of [0.87, 0.8]) kawungFlower(b, `forearm${side}`, [s * 0.27, y, 0.046], 0.036)
  }
  // Ikat kepala.
  b.shell('head', '#8a5a2b', [0.22, 0.04, 0.21], [0, 1.43, 0], 0.015)
  b.shell('head', '#8a5a2b', [0.07, 0.05, 0.05], [0, 1.43, -0.115], 0.018)
}

function minibus(b) {
  const white = '#f1f3f0'
  const lamp = [3, 2.7, 1.9]
  const chrome = '#cfd6dc'
  b.block('chest', white, [0.366, 0.045, 0.216], [0, 1.0, 0])
  // Deretan kotak-kotak di pita putih.
  for (let i = 0; i < 7; i++) b.block('chest', '#14161a', [0.024, 0.02, 0.01], [-0.15 + i * 0.05, 1.0 + (i % 2 ? 0.01 : -0.01), 0.109])
  for (const s of [1, -1]) {
    b.dot('chest', chrome, [0.07, 0.07, 0.03], [s * 0.13, 1.11, 0.1])
    b.dot('chest', lamp, [0.05, 0.05, 0.03], [s * 0.13, 1.11, 0.108])
    // Kaca spion.
    b.block('head', '#22272c', [0.05, 0.012, 0.012], [s * 0.14, 1.41, 0.07])
    b.shell('head', chrome, [0.02, 0.07, 0.05], [s * 0.17, 1.41, 0.075], 0.008)
  }
  b.shell('chest', chrome, [0.3, 0.03, 0.03], [0, 0.915, 0.1], 0.01)
  b.shell('head', white, [0.12, 0.035, 0.06], [0, 1.462, 0.02], 0.01)
  limbBands(b, white, { thigh: [0.6], shin: [0.26], forearm: [0.83] }, 0.03)
}

function peacock(b) {
  const gold = '#e2b84a'
  const feathers = 9
  for (let i = 0; i < feathers; i++) {
    const angle = ((i - (feathers - 1) / 2) / (feathers - 1)) * 2.5
    const reach = 0.5 - Math.abs(angle) * 0.07
    const [dx, dy] = [Math.sin(angle), Math.cos(angle)]
    const base = [0, 1.06, -0.19]
    const along = (distance, z = 0) => [base[0] + dx * distance, base[1] + dy * distance, base[2] + z]
    b.block('chest', i % 2 ? '#0f7a5f' : '#1295a0', [0.055, reach, 0.012], along(reach / 2), [0, 0, -angle])
    b.dot('chest', gold, [0.13, 0.17, 0.02], along(reach), [0, 0, -angle])
    b.dot('chest', '#123a9c', [0.085, 0.11, 0.028], along(reach + 0.005), [0, 0, -angle])
    b.dot('chest', [0.15, 2.1, 1.9], [0.042, 0.055, 0.036], along(reach + 0.01), [0, 0, -angle])
  }
  // Jambul.
  for (const lean of [-0.35, 0, 0.35]) {
    b.strut('head', gold, 0.004, 0.005, 0.11, [Math.sin(lean) * 0.05, 1.5, -0.01])
    b.dot('head', '#123a9c', [0.034, 0.034, 0.034], [Math.sin(lean) * 0.1, 1.56, -0.01])
  }
  b.shell('chest', gold, [0.2, 0.02, 0.02], [0, 1.18, 0.1], 0.008)
  limbBands(b, gold, { thigh: [0.7, 0.49], shin: [0.34, 0.17], forearm: [0.9, 0.76] }, 0.012)
}

function beetle(b) {
  const horn = '#2a1c14'
  // Tanduk melengkung dari tiga ruas.
  b.strut('head', horn, 0.028, 0.04, 0.1, [0, 1.48, 0.05])
  b.strut('head', horn, 0.02, 0.028, 0.1, [0, 1.555, 0.09], [0.75, 0, 0])
  b.cone('head', horn, 0.02, 0.1, [0, 1.6, 0.165], [1.25, 0, 0])
  for (const s of [1, -1]) b.cone('head', horn, 0.014, 0.07, [s * 0.03, 1.615, 0.115], [0.7, 0, -s * 0.9])
  // Dua sayap keras di punggung.
  for (const s of [1, -1]) {
    b.dot('chest', '#1d4a35', [0.21, 0.46, 0.17], [s * 0.095, 1.0, -0.15], [0.12, 0, s * 0.08])
    b.dot('chest', '#3aa36c', [0.035, 0.3, 0.02], [s * 0.12, 1.02, -0.232], [0.12, 0, s * 0.08])
  }
  for (const [side, s] of SIDES) {
    b.cone(`forearm${side}`, horn, 0.022, 0.08, [s * 0.325, 0.85, 0], [0, 0, -s * 1.3])
    b.cone(`shin${side}`, horn, 0.02, 0.07, [s * 0.11, 0.33, -0.08], [-1.2, 0, 0])
  }
}

function neon(b, { glow }) {
  const line = 0.012
  for (const s of [1, -1]) {
    b.block('chest', glow, [line, 0.19, line], [s * 0.13, 1.075, 0.104])
    b.block('chest', glow, [0.055, line, line], [s * 0.105, 0.985, 0.104])
    b.block('chest', glow, [line, 0.2, line], [s * 0.1, 1.08, -0.162])
    b.block('head', glow, [line, line, 0.16], [s * 0.08, 1.443, 0])
  }
  for (const [side, s] of SIDES) {
    b.block(`thigh${side}`, glow, [line, 0.2, line], [s * 0.15, 0.6, 0.068])
    b.block(`thigh${side}`, glow, [line, 0.2, line], [s * 0.08, 0.6, 0.068])
    b.block(`shin${side}`, glow, [line, 0.18, line], [s * 0.11, 0.25, 0.066])
    b.block(`forearm${side}`, glow, [line, 0.15, line], [s * 0.27, 0.83, 0.046])
    b.block(`foot${side}`, glow, [0.124, line, 0.18], [s * 0.11, 0.028, 0.03])
  }
  limbBands(b, glow, { forearm: [0.76] }, 0.01)
}

function volcano(b) {
  const lava = [1.9, 0.16, 0.01]
  const ember = [3, 0.95, 0.06]
  const rock = '#1b1716'
  // Inti terang di dalam retakan merah.
  const crack = (joint, x, y, z, length, tilt) => {
    b.block(joint, lava, [0.026, length, 0.01], [x, y, z], [0, 0, tilt])
    b.block(joint, ember, [0.01, length * 0.9, 0.016], [x, y, z], [0, 0, tilt])
  }
  // Retakan bercabang di dada, depan dan belakang.
  for (const z of [0.103, -0.162]) {
    crack('chest', -0.12, 1.12, z, 0.1, 0.5)
    crack('chest', -0.1, 1.05, z, 0.08, -0.4)
    crack('chest', 0.125, 1.08, z, 0.13, -0.25)
    crack('chest', 0.1, 1.0, z, 0.06, 0.8)
  }
  crack('chest', 0.03, 0.95, 0.096, 0.08, 0.9)
  crack('chest', -0.05, 0.945, 0.096, 0.07, -0.7)
  b.shell('chest', ember, [0.27, 0.016, 0.02], [0, 0.985, 0.092], 0.006)
  // Kawah di kepala.
  for (let i = 0; i < 8; i++) {
    const angle = (i / 8) * Math.PI * 2
    b.cone('head', rock, 0.032, 0.075 + (i % 3) * 0.018, [Math.sin(angle) * 0.075, 1.475, Math.cos(angle) * 0.07 - 0.005], [Math.cos(angle) * 0.25, 0, -Math.sin(angle) * 0.25], 5)
  }
  b.dot('head', ember, [0.12, 0.05, 0.11], [0, 1.452, -0.005])
  for (const [side, s] of SIDES) {
    b.cone(`arm${side}`, rock, 0.04, 0.12, [s * 0.3, 1.255, -0.02], [0, 0, -s * 0.35], 5)
    b.cone(`arm${side}`, rock, 0.03, 0.09, [s * 0.32, 1.225, 0.045], [0.3, 0, -s * 0.6], 5)
    b.dot(`arm${side}`, ember, [0.05, 0.03, 0.06], [s * 0.285, 1.222, 0.01])
    crack(`thigh${side}`, s * 0.13, 0.65, 0.071, 0.1, 0.45)
    crack(`thigh${side}`, s * 0.1, 0.56, 0.071, 0.1, -0.5)
    crack(`shin${side}`, s * 0.12, 0.28, 0.064, 0.1, 0.35)
    crack(`shin${side}`, s * 0.1, 0.2, 0.064, 0.07, -0.6)
    crack(`forearm${side}`, s * 0.27, 0.84, 0.046, 0.12, 0.35)
  }
}

function royal(b) {
  const ruby = '#b3122a'
  const cloth = '#8f1022'
  const cream = '#f4ead2'
  // Mahkota.
  b.strut('head', '#f0bd2e', 0.105, 0.1, 0.045, [0, 1.462, -0.005])
  for (let i = 0; i < 8; i++) {
    const angle = (i / 8) * Math.PI * 2
    b.cone('head', '#f0bd2e', 0.03, 0.085, [Math.sin(angle) * 0.092, 1.52, Math.cos(angle) * 0.092 - 0.005], [0, 0, 0], 4)
    b.dot('head', i % 2 ? '#e8f4ff' : ruby, [0.024, 0.024, 0.024], [Math.sin(angle) * 0.103, 1.463, Math.cos(angle) * 0.103 - 0.005])
  }
  b.dot('head', cloth, [0.17, 0.11, 0.17], [0, 1.475, -0.005])
  // Jubah dari tiga lembar yang melebar ke bawah.
  b.shell('chest', cream, [0.4, 0.05, 0.08], [0, 1.2, -0.13], 0.02)
  for (const [x, tilt] of [[-0.14, -0.1], [0, 0], [0.14, 0.1]]) {
    b.block('chest', cloth, [0.17, 0.62, 0.016], [x * 1.12, 0.89, -0.235], [0.13, 0, tilt])
    b.block('chest', cream, [0.17, 0.04, 0.022], [x * 1.32, 0.585, -0.276], [0.13, 0, tilt])
  }
  b.dot('chest', ruby, [0.06, 0.06, 0.03], [0, 1.17, 0.108])
  for (const s of [1, -1]) b.dot('chest', ruby, [0.03, 0.03, 0.02], [s * 0.13, 1.14, 0.106])
  limbBands(b, ruby, { thigh: [0.69], shin: [0.34], forearm: [0.9] }, 0.014)
}

export const SKIN_LOOKS = {
  seragam: {},
  karat: { tones: ['#8f4b2a', '#a85f35', '#6f3a24', '#7b6858', '#94532f'], dark: '#2b211c', decorate: rust, surface: { roughness: 0.85, metalness: 0.25 } },
  rimba: { tones: ['#4c5b33', '#6d7143', '#33421f', '#8a7d53'], dark: '#1c2016', surface: { roughness: 0.8, metalness: 0.05 } },
  beton: { tones: ['#8f9599', '#7f868b'], dark: '#2a2e32', decorate: concrete, surface: { roughness: 0.9, metalness: 0 } },
  toska: { tones: ['#1aa294', '#0f7f77'], decorate: teal },
  proyek: { tones: ['#f3b417'], dark: '#24272b', decorate: digger },
  macan: { tones: ['#d39239'], dark: '#241a12', decorate: tiger },
  kawung: { tones: ['#5b3118'], dark: '#2a180d', decorate: batik, surface: { roughness: 0.6, metalness: 0.05 } },
  angkot: { tones: ['#1f8a45', '#1b7a3d'], decorate: minibus, surface: { roughness: 0.28, metalness: 0.2 } },
  merak: { tones: ['#0d6f8c', '#0b5a7c'], dark: '#0b2430', decorate: peacock, surface: { roughness: 0.3, metalness: 0.45 } },
  kumbang: { tones: ['#173a2c', '#12302a'], dark: '#0c0f0e', decorate: beetle, surface: { roughness: 0.16, metalness: 0.6 } },
  neon: { tones: ['#171a21'], dark: '#0b0d10', decorate: neon, surface: { roughness: 0.3, metalness: 0.4 } },
  merapi: { tones: ['#2f2724', '#3a302c', '#262020'], dark: '#120f0e', decorate: volcano, surface: { roughness: 0.92, metalness: 0 } },
  sultan: { tones: ['#d8a21e', '#e3b232'], dark: '#4a3209', decorate: royal, surface: { roughness: 0.24, metalness: 0.75 } },
}
