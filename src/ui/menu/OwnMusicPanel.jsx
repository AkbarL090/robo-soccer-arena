import { MUSIC_SLOTS } from '../../config/music'
import { game } from '../../match/game'
import { useGameState } from '../../match/useGameState'

function Song({ id, title, start, slot }) {
  return (
    <li>
      <span>{title}</span>
      {slot === 'gol' && (
        <label>
          mulai detik
          <input
            type="number"
            min="0"
            max="600"
            defaultValue={start}
            onBlur={(event) => game.music.updateOwn(id, { start: Math.min(600, Math.max(0, Number(event.target.value) || 0)) })}
          />
        </label>
      )}
      <button type="button" onClick={() => game.music.removeOwn(id)}>
        Hapus
      </button>
    </li>
  )
}

/** Pemain memilih berkas lagunya sendiri untuk tiap bagian game. */
export default function OwnMusicPanel() {
  const songs = useGameState((state) => state.ownSongs)
  const add = (slot) => (event) => {
    game.music.addOwn([...event.target.files], slot).catch(() => {})
    event.target.value = ''
  }
  return (
    <section className="own-music">
      <h2>Laguku</h2>
      <p className="setting-note">Pilih berkas lagu di perangkat ini. Lagunya hanya tersimpan dan terdengar di browser ini, teman mainmu tidak mendengarnya.</p>
      {Object.entries(MUSIC_SLOTS).map(([slot, { label }]) => {
        const mine = songs.filter((song) => song.slot === slot)
        return (
          <div key={slot} className="music-slot">
            <h3>{label}</h3>
            <label className="file-button">
              Tambah lagu
              <input type="file" accept="audio/*" multiple onChange={add(slot)} />
            </label>
            {mine.length ? (
              <ul>
                {mine.map((song) => (
                  <Song key={song.id} {...song} />
                ))}
              </ul>
            ) : (
              <p className="setting-note">Belum ada, jadi memakai lagu koplo bawaan.</p>
            )}
          </div>
        )
      })}
    </section>
  )
}
