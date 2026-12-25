const round = (value) => value.toFixed(2)

/** Garis tepi roda gigi. Modul sama untuk semua roda, supaya giginya benar-benar bertaut. */
export function gearPath(teeth, module) {
  const pitch = (teeth * module) / 2
  const outer = pitch + module * 0.92
  const root = pitch - module * 1.05
  const step = (Math.PI * 2) / teeth
  const points = []
  for (let i = 0; i < teeth; i++) {
    for (const [radius, at] of [[root, -0.3], [outer, -0.135], [outer, 0.135], [root, 0.3]]) {
      const angle = (i + at) * step
      points.push(`${round(Math.cos(angle) * radius)} ${round(Math.sin(angle) * radius)}`)
    }
  }
  return `M${points.join('L')}Z`
}

/**
 * Roda berikutnya ditempelkan pada roda sebelumnya di arah tertentu (derajat).
 * `start` adalah sudut awal yang membuat giginya masuk ke celah tetangganya.
 */
export function meshGears(module, first, others) {
  const gears = [{ ...first, start: 0, spin: 1 }]
  for (const { teeth, toward, ...rest } of others) {
    const from = gears[gears.length - 1]
    const reach = ((from.teeth + teeth) * module) / 2
    const angle = (toward * Math.PI) / 180
    const ratio = from.teeth / teeth
    gears.push({
      ...rest,
      teeth,
      x: from.x + Math.cos(angle) * reach,
      y: from.y + Math.sin(angle) * reach,
      start: toward + 180 + 180 / teeth + (toward - from.start) * ratio,
      spin: -from.spin * ratio,
    })
  }
  return gears
}
