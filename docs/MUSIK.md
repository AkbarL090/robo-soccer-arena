# Musik dan efek suara

## Pilihan musik

Atur di **Pengaturan > Musik**.

| Pilihan | Menu utama | Siapkan laga | Gol dan kemenangan |
|---|---|---|---|
| Koplo | Goyang Tribun | Rental Sore | Gol Koplo |
| Rock | Lampu Stadion | Papan Taktik | Gol Rock |
| Laguku | Berkas pilihanmu | Berkas pilihanmu | Berkas pilihanmu, bisa mulai dari detik tertentu |

Tidak ada musik selama bola bergulir, supaya penonton dan komentator tetap terdengar.

## Laguku

Lagu artis dilindungi hak cipta, jadi tidak ikut di dalam game. Jika kamu punya berkasnya, tambahkan sendiri lewat **Laguku**. Berkas disimpan di browser itu saja (IndexedDB), tidak diunggah ke Firebase, dan tidak terdengar oleh teman mainmu. Jangan menaruh lagu artis di folder `public/`, karena isinya ikut terpasang di internet.

## Asal suara

- Enam lagu bawaan disusun khusus untuk game ini dan dimainkan dengan bank suara FluidR3 GM (lisensi MIT). Kendangnya disintesis.
- Peluit, sorakan, dan bunyi menu di `public/sfx/` dibuat dengan earshot (MIT), dari model rekaman domain publik (CC0).
- Daftar lagu ada di `src/config/music.js`.
