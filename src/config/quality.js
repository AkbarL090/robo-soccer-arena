export const QUALITY_LEVELS = {
  tinggi: { label: 'Tinggi', maxDpr: 1.5, shadowMapSize: 2048, antialias: true, anisotropy: 8, reflections: true, crowd: 0.85, effects: 1 },
  sedang: { label: 'Sedang', maxDpr: 1, shadowMapSize: 1024, antialias: true, anisotropy: 4, reflections: true, crowd: 0.55, effects: 0.7 },
  rendah: { label: 'Rendah', maxDpr: 0.75, shadowMapSize: 0, antialias: false, anisotropy: 1, reflections: false, crowd: 0.25, effects: 0.4 },
}

export const QUALITY_OPTIONS = { otomatis: { label: 'Otomatis' }, ...QUALITY_LEVELS }

// Layar ponsel kecil dan rapat, jadi resolusi lebih tinggi masih murah.
const TOUCH_MAX_DPR = 1.5
const SOFTWARE_MAX_DPR = 0.5

const SOFTWARE_RENDERERS = /swiftshader|llvmpipe|software|basic render/i
const INTEGRATED_GPUS = /intel|radeon\(tm\) (r\d|graphics|vega)|uhd|iris/i

export const isTouchDevice = () => window.matchMedia('(pointer: coarse)').matches

/** Membaca nama GPU lewat konteks sementara. */
export function detectGraphics() {
  const canvas = document.createElement('canvas')
  const gl = canvas.getContext('webgl2')
  if (!gl) return { supported: false, software: false, integrated: false, name: '' }
  const info = gl.getExtension('WEBGL_debug_renderer_info')
  const name = String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER))
  gl.getExtension('WEBGL_lose_context')?.loseContext()
  return { supported: true, software: SOFTWARE_RENDERERS.test(name), integrated: INTEGRATED_GPUS.test(name), name }
}

/** Menggabungkan pilihan pengguna dengan kemampuan perangkat. */
export function resolveQuality(choice, graphics) {
  const adaptive = choice === 'otomatis'
  let level = choice
  if (adaptive) {
    if (graphics.software) level = 'rendah'
    else level = isTouchDevice() || graphics.integrated ? 'sedang' : 'tinggi'
  }
  const quality = { ...QUALITY_LEVELS[level], level, adaptive }
  if (graphics.software) Object.assign(quality, { maxDpr: SOFTWARE_MAX_DPR, crowd: 0 })
  else if (isTouchDevice() && level !== 'rendah') quality.maxDpr = TOUCH_MAX_DPR
  return quality
}
