import { gearPath, meshGears } from './gears'

const BELT = ['skin-sultan', 'bola-lava', 'skin-merak', 'bola-semangka', 'skin-macan', 'bola-supernova', 'skin-kumbang', 'bola-disko']
const MODULE = 9
// Satu putaran roda pertama, dalam detik.
const TURN = 16
const GEARS = meshGears(MODULE, { teeth: 18, x: 226, y: 74, color: '#dfe5eb' }, [
  { teeth: 11, toward: 163, color: '#f26a1b' },
  { teeth: 14, toward: 205, color: '#8fa3b0' },
])

function Together() {
  return (
    <>
      <img className="art-kicker" src="/menu/bareng-a.webp" alt="" />
      <img className="art-friend" src="/menu/bareng-b.webp" alt="" />
      <span className="art-pass">
        <img src="/koleksi/bola-klasik.webp" alt="" />
      </span>
    </>
  )
}

/** Barang koleksi lewat di atas ban berjalan. Daftarnya digandakan agar putarannya tidak terputus. */
function Belt() {
  return (
    <div className="art-belt">
      <div className="art-items">
        {[...BELT, ...BELT].map((name, index) => (
          <img key={index} src={`/koleksi/${name}.webp`} alt="" />
        ))}
      </div>
    </div>
  )
}

function Gears() {
  return (
    <svg className="art-gears" viewBox="0 0 330 190" preserveAspectRatio="xMidYMid slice">
      {GEARS.map(({ teeth, x, y, color, start, spin }) => (
        <g key={teeth} transform={`translate(${x} ${y}) rotate(${start})`}>
          <g className="art-gear" style={{ animationDuration: `${TURN / Math.abs(spin)}s`, animationDirection: spin > 0 ? 'normal' : 'reverse' }}>
            <path d={gearPath(teeth, MODULE)} fill={color} />
            {[0, 60, 120, 180, 240, 300].map((angle) => (
              <circle key={angle} r={teeth * 0.62} cx={teeth * 2.55} transform={`rotate(${angle})`} className="art-hole" />
            ))}
            <circle r={teeth * 0.95} className="art-hole" />
            <circle r={teeth * 0.45} fill={color} />
          </g>
        </g>
      ))}
    </svg>
  )
}

const ARTS = { bareng: Together, koleksi: Belt, atur: Gears }

/** Gambar bergerak di kartu menu. Hanya hiasan, jadi disembunyikan dari pembaca layar. */
export default function MenuArt({ kind }) {
  const Art = ARTS[kind]
  return (
    <span className={`art art-${kind}`} aria-hidden="true">
      <Art />
    </span>
  )
}
