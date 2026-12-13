[English](README.md) | **Bahasa Indonesia**

# Lorong Waktu: Petualangan Sejarah Dunia

Lorong Waktu adalah game platformer edukasi yang berjalan di browser. Pemain menjelajahi tiga zaman sejarah dunia, mengumpulkan artefak yang membuka kartu fakta, menghindari atau menginjak musuh khas setiap zaman, lalu menjawab satu soal kuis di Gerbang Waktu untuk lanjut ke zaman berikutnya. Teks game berbahasa Indonesia.

Game ditulis dengan JavaScript biasa dan HTML5 Canvas tanpa langkah build: efek suara disintesis dengan Web Audio API, sehingga tidak ada berkas audio. Game ini adalah PWA dengan service worker, sehingga dapat dipasang di ponsel dan dimainkan secara offline setelah kunjungan pertama.

| Zaman | Periode | Musuh |
|---|---|---|
| 1. Mesir Kuno | sekitar 3100 sampai 30 SM | Kumbang scarab |
| 2. Romawi Kuno | 753 SM sampai 476 M | Angsa (merujuk pada angsa penyelamat Capitolium) |
| 3. Eropa Abad Pertengahan | 1066 sampai 1450 M | Tikus (pembawa Maut Hitam) |

## Tampilan

<p align="center">
  <img src="docs/screenshots/lorong-waktu-1.webp" width="100%" alt="Lorong Waktu" />
</p>
<p align="center">
  <img src="docs/screenshots/lorong-waktu-2.webp" width="49%" alt="Lorong Waktu" />
  <img src="docs/screenshots/lorong-waktu-3.webp" width="49%" alt="Lorong Waktu" />
</p>

## Fitur

- Tiga level, satu per zaman, masing-masing dengan empat artefak yang membuka kartu fakta dan titik pemeriksaan (checkpoint) di sepanjang jalan.
- Musuh khas tiap zaman yang dapat dihindari atau diinjak.
- Soal kuis di Gerbang Waktu pada akhir setiap level.
- Lompatan dengan tinggi yang dapat diatur (tahan tombol untuk lompatan lebih tinggi).
- Jeda, tombol suara, dan skor tertinggi yang disimpan di browser (`localStorage`).
- Kontrol keyboard di desktop dan tombol di layar yang muncul otomatis pada perangkat sentuh.
- PWA yang dapat dipasang dan dimainkan offline.

## Kontrol

| Tombol | Fungsi |
|---|---|
| `Kiri` `Kanan` atau `A` `D` | Bergerak |
| `Spasi`, `Atas`, atau `W` | Lompat (tahan untuk lompat lebih tinggi, injak musuh untuk mengalahkannya) |
| `P` / `Esc` | Jeda |
| `M` | Suara hidup/mati |
| `1` `2` `3` | Di menu: langsung ke zaman tertentu. Di kuis: memilih jawaban |

## Struktur proyek

```
index.html, style.css   Halaman, menu, kartu fakta, kuis
js/levels.js            Data level, artefak, fakta sejarah, kuis
js/game.js              Mesin game (fisika, musuh, gambar, layar)
js/audio.js             Efek suara sintetis (tanpa berkas audio)
manifest.webmanifest    Pemasangan ke layar utama dan layar penuh di ponsel
sw.js                   Service worker untuk bermain offline setelah kunjungan pertama
icons/, favicon.ico     Favicon dan ikon pemasangan
assets/                 Gambar siap pakai (PNG transparan / JPG)
assets/raw/             Gambar asli hasil pembuatan dengan Gemini
tools/process_assets.py Menghapus latar magenta dan mengubah ukuran gambar
tools/make_icons.py     Membuat ulang semua ikon dan favicon
tools/accept_save_dialog.ps1  Menekan Save otomatis saat mengunduh gambar dari Gemini
```

## Memulai

Buka `index.html` di browser, atau sajikan foldernya secara lokal:

```bash
python -m http.server 8000
```

Lalu buka http://localhost:8000. Tidak ada langkah instalasi dan tidak ada variabel lingkungan yang diperlukan.

### Mengubah level

Semua level berada di `js/levels.js`. Aturan tata letak yang dipakai: jurang maksimal 150 px, selisih tinggi antar-ledge maksimal 100 px, dan ledge yang tinggi sebaiknya berakhir minimal sekitar 120 px sebelum tepi jurang agar pemain yang melompat turun tidak jatuh.

### Aset

Gambar memakai gaya pixel art 16-bit yang dibuat dengan Gemini. Sprite dibuat di atas latar magenta polos, lalu `tools/process_assets.py` menghapus latar dan memperkecil ukurannya. Taruh gambar baru di `assets/raw/` dengan nama berkas yang tercantum di skrip, lalu jalankan:

```bash
python tools/process_assets.py
```

Jika Anda menambah atau mengganti nama berkas gambar atau skrip, perbarui daftar `CORE` di `sw.js` agar mode offline tetap lengkap.

### Deploy

Tidak ada langkah build, jadi hosting statis apa pun dapat dipakai (proyek ini disiapkan untuk Vercel). Di Vercel, biarkan Framework Preset sebagai Other dan kosongkan perintah build. `.vercelignore` menjaga `assets/raw`, `tools`, dan README agar tidak ikut terunggah pada deploy lewat CLI.

## Konteks

Proyek pribadi, dimulai pada Oktober 2026.
