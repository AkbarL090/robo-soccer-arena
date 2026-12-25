/** Ikon tombol sentuh, digambar garis tunggal supaya terbaca di ukuran kecil. */
const PATHS = {
  tendang: 'M4 5v8c0 2 1 3 3 3h9l4 2M4 13h7l3 3M17 7a2.6 2.6 0 1 0 .01 0',
  tembak: 'M12 3v5M12 16v5M3 12h5M16 12h5M12 12h.01',
  oper: 'M3 12h13M11 7l5 5-5 5M20.5 7v10',
  tackle: 'M3 19h18M5 14l6-1 4 3M11 13l3-6M14.5 4.5h.01M17 15l4-2',
  ganti: 'M4 9h13M13 5l4 4-4 4M20 16H7M11 12l-4 4 4 4',
  sprint: 'M5 6l6 6-6 6M12 6l6 6-6 6',
  dash: 'M3 8h7M3 12h10M3 16h7M13 6l7 6-7 6',
  perisai: 'M12 3l7.5 3v5.5c0 4.6-3.1 7.9-7.5 9.5-4.4-1.6-7.5-4.9-7.5-9.5V6z',
  petir: 'M13.5 2.5L5 14h6l-1.5 7.5L19 10h-6.5z',
  peluru: 'M5 20V10c0-3 1-5 2-6 1 1 2 3 2 6v10zM11 20V10c0-3 1-5 2-6 1 1 2 3 2 6v10zM17 20V10c0-3 1-5 2-6 1 1 2 3 2 6v10z',
  emote: 'M12 3a9 9 0 1 0 .01 0M8.5 10h.01M15.5 10h.01M8 14c1 2 2.4 2.8 4 2.8s3-.8 4-2.8',
}

export default function ActionIcon({ name }) {
  return (
    <svg className="action-icon" viewBox="0 0 24 24" aria-hidden="true">
      <path d={PATHS[name]} />
    </svg>
  )
}
