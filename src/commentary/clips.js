import { TEAMS } from '../config/teams.js'
import { KEEPER_LINES, LINES } from './lines.js'

const slug = (text) => text.toLowerCase().replace(/[^a-z0-9]+/g, '-')
const MOODS = { casual: 'santai', shouting: 'heboh' }
const moodOf = (line) => MOODS[line.match(/^\[(\w+)/)?.[1]] ?? 'semangat'
const withoutTags = (line) => line.replace(/\[[^\]]*\]\s*/g, '')
// "Tim A" lebih wajar diucapkan daripada "TIM A".
const teamName = (name) => name[0] + name.slice(1).toLowerCase().replace(/ (\w)$/, (_, letter) => ` ${letter.toUpperCase()}`)

/** Mengisi satu kalimat. Mengembalikan teks untuk layar, naskah untuk pengisi suara, dan nama klipnya. */
export function fillLine(key, index, data = {}) {
  let id = `${key}-${index + 1}`
  const line = LINES[key][index]
  const valueOf = (mark) => (mark === 't' ? teamName(TEAMS[data.team].name) : data[mark])
  const mark = line.match(/\{([nlt])\}/)?.[1]
  if (mark) id += `-${slug(valueOf(mark))}`
  const script = line.replace(/\{([nlt])\}/g, (_, name) => valueOf(name))
  return { id, text: withoutTags(script), script, mood: moodOf(line) }
}

/** Klip tambahan untuk nama orang yang main bareng. Kalimat khusus kiper dilewati, karena kiper biasanya AI. */
function listPlayerClips(name) {
  return Object.entries(LINES).flatMap(([key, lines]) =>
    KEEPER_LINES.includes(key) ? [] : lines.flatMap((line, index) => (/\{[nl]\}/.test(line) ? [fillLine(key, index, { n: name, l: name })] : [])),
  )
}

/** Seluruh klip yang dibutuhkan game, ditambah nama pemain jika ada. */
export function listClips(players = []) {
  const teams = Object.keys(TEAMS)
  const clips = Object.entries(LINES).flatMap(([key, lines]) =>
    lines.flatMap((line, index) => {
      if (line.includes('{t}')) return teams.map((team) => fillLine(key, index, { team }))
      if (!/\{[nl]\}/.test(line)) return [fillLine(key, index)]
      const names = teams.flatMap((team) => (KEEPER_LINES.includes(key) ? TEAMS[team].robots.slice(0, 1) : TEAMS[team].robots))
      return names.map((name) => fillLine(key, index, { n: name, l: name }))
    }),
  )
  // Nama pemain bisa sama dengan nama robot, jadi klipnya cukup satu.
  return [...new Map([...clips, ...players.flatMap(listPlayerClips)].map((clip) => [clip.id, clip])).values()]
}
