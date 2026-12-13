# Lorong Waktu: Petualangan Sejarah Dunia

Game platformer edukasi di browser. Kamu menjelajahi tiga zaman sejarah dunia, mengumpulkan artefak yang membuka kartu fakta, menghindari (atau menginjak) musuh, lalu menjawab satu kuis di Gerbang Waktu untuk lanjut ke zaman berikutnya.

| Zaman | Periode | Musuh |
| --- | --- | --- |
| 1. Mesir Kuno | ± 3100 – 30 SM | Kumbang scarab |
| 2. Romawi Kuno | 753 SM – 476 M | Angsa (ingat angsa penyelamat Capitolium) |
| 3. Eropa Abad Pertengahan | 1066 – 1450 M | Tikus (pembawa Maut Hitam) |

## Tampilan

<p align="center">
  <img src="docs/screenshots/lorong-waktu-1.webp" width="100%" alt="Lorong Waktu" />
</p>
<p align="center">
  <img src="docs/screenshots/lorong-waktu-2.webp" width="49%" alt="Lorong Waktu" />
  <img src="docs/screenshots/lorong-waktu-3.webp" width="49%" alt="Lorong Waktu" />
</p>

## Cara main

Buka `index.html` di browser (klik dua kali sudah cukup). Kalau mau lewat server lokal:

```bash
python -m http.server 8000
```

lalu buka http://localhost:8000.

| Tombol | Fungsi |
| --- | --- |
| `←` `→` atau `A` `D` | Bergerak |
| `Spasi`, `↑` atau `W` | Lompat (tahan untuk lompat lebih tinggi, injak musuh untuk mengalahkannya) |
| `P` / `Esc` | Jeda |
| `M` | Suara hidup/mati |
| `1` `2` `3` | Di menu: langsung ke zaman tertentu. Di kuis: pilih jawaban |

Di layar sentuh tombol bermain muncul otomatis. Skor tertinggi disimpan di browser.

## Struktur

```
index.html, style.css   halaman, menu, kartu fakta, kuis
js/levels.js            data level, artefak, fakta sejarah, kuis
js/game.js              mesin permainan (fisika, musuh, gambar, layar-layar)
js/audio.js             efek suara sintetis (tanpa file audio)
manifest.webmanifest    "Add to Home Screen" dan layar penuh di HP
sw.js                   service worker: game tetap bisa dimainkan offline setelah kunjungan pertama
favicon.ico             ikon tab browser (16/32/48 px)
icons/favicon.svg       ikon tab versi vektor (dipakai browser modern)
icons/icon-*.png        ikon saat game dipasang di HP/PC; apple-touch-icon.png untuk iPhone
icons/lorong-waktu.ico  ikon untuk shortcut desktop Windows
assets/                 gambar siap pakai (PNG transparan / JPG)
assets/raw/             gambar asli hasil generate Gemini
tools/process_assets.py menghapus background magenta dan mengubah ukuran gambar
tools/make_icons.py     membuat ulang semua ikon dan favicon (jalankan: python tools/make_icons.py)
tools/accept_save_dialog.ps1  menekan Save otomatis saat mengunduh gambar dari Gemini
```

## Deploy ke Vercel (gratis)

Tidak ada build step: Vercel cukup menyajikan file statis di folder ini.

1. **Lewat GitHub:** `git init`, commit, push ke repo baru, lalu "Add New Project" di vercel.com dan pilih repo itu. Biarkan Framework Preset = *Other*, kosongkan Build Command, dan Output Directory dibiarkan default.
2. **Atau lewat CLI:** jalankan `npx vercel` di folder ini (login lewat browser), lalu `npx vercel --prod`.

`.vercelignore` mencegah `assets/raw` (±18 MB), `tools`, dan README ikut terunggah saat deploy lewat CLI. Kalau file-file itu tetap ikut terunggah (misalnya lewat GitHub), tidak masalah: file itu hanya terkirim ke pemain kalau ada yang memintanya langsung. Jika tidak ingin menyimpannya di repo, tambahkan `assets/raw/` ke `.gitignore`.

Setelah itu buka URL-nya di HP (mode landscape). Di Chrome Android pilih menu ⋮ → *Install app* / *Add to Home screen*, di iPhone Safari pilih Share → *Add to Home Screen*, supaya main layar penuh dan bisa offline.

Kalau kamu menambah atau mengganti nama file gambar/skrip, perbarui daftar `CORE` di `sw.js` supaya mode offline tetap lengkap.

## Menambah atau mengubah level

Semua level ada di `js/levels.js`. Aturan tata letak yang dipakai: jurang maksimal 150 px, selisih tinggi antar-ledge maksimal 100 px, dan ledge yang tinggi sebaiknya berakhir minimal ±120 px sebelum tepi jurang supaya pemain yang melompat turun tidak jatuh.

## Aset gambar

Semua gambar dibuat dengan Gemini bergaya pixel art 16-bit. Sprite dibuat di atas latar magenta polos, lalu `tools/process_assets.py` memotong latar dan memperkecil ukurannya:

```bash
python tools/process_assets.py
```

Taruh gambar baru di `assets/raw/` dengan nama yang sama dengan daftar di skrip (misalnya `player.jpeg`), lalu jalankan perintah di atas.
