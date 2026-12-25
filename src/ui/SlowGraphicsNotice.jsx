/** Muncul jika browser menggambar dengan CPU, penyebab paling umum FPS sangat rendah. */
export default function SlowGraphicsNotice() {
  return (
    <div className="notice" role="alert">
      <strong>Browser ini tidak memakai kartu grafis</strong>
      <p>Game digambar dengan prosesor, jadi lambat dan buram. Untuk memperbaikinya di Chrome:</p>
      <ol>
        <li>Buka Setelan, lalu Sistem, dan nyalakan “Gunakan akselerasi grafis jika tersedia”.</li>
        <li>Tutup semua jendela Chrome, lalu buka lagi.</li>
        <li>Jika masih muncul, perbarui driver kartu grafis atau pakai Edge.</li>
      </ol>
    </div>
  )
}
