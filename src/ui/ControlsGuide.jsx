const KEYBOARD = [
  ['W A S D', 'Bergerak'],
  ['Shift', 'Sprint'],
  ['Space', 'Tendang, tahan untuk tenaga'],
  ['E', 'Operan'],
  ['Q', 'Ganti pemain'],
  ['F', 'Tackle'],
  ['Mouse', 'Arahkan kamera'],
  ['T G B', 'Emote, saat robot berhenti'],
  ['Esc', 'Jeda'],
]
const KEYBOARD_COMBAT = [
  ['Klik kiri', 'Tembak, atau tendang saat membawa bola'],
  ['1 2 3 / scroll', 'Ganti senjata'],
  ['R / klik kanan', 'Perisai, atau Petir saat membawa bola'],
  ['C', 'Dash'],
]
const TOUCH = [
  ['Joystick kiri', 'Bergerak'],
  ['Geser layar', 'Arahkan kamera'],
  ['Tendang', 'Tahan untuk tenaga'],
  ['Sprint', 'Ketuk untuk nyala atau mati'],
  ['Emote', 'Ketuk saat robot berhenti'],
]
const TOUCH_COMBAT = [
  ['Tembak', 'Berubah jadi Tendang saat membawa bola'],
  ['Perisai', 'Berubah jadi Petir saat membawa bola'],
  ['Senjata', 'Ketuk tombol peluru untuk mengganti'],
]

export default function ControlsGuide({ touch, hasWeapons }) {
  const rows = [...(touch ? TOUCH : KEYBOARD), ...(hasWeapons ? (touch ? TOUCH_COMBAT : KEYBOARD_COMBAT) : [])]
  return (
    <dl className="controls-guide">
      {rows.map(([key, action]) => (
        <div key={key}>
          <dt>{key}</dt>
          <dd>{action}</dd>
        </div>
      ))}
    </dl>
  )
}
