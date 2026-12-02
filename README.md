# Desain dan Konstruksi Pengelasan

Web pembelajaran interaktif untuk mata kuliah Desain dan Konstruksi Pengelasan (Prodi Pengelasan), mengacu pada Modul 3 *Construction and Design* IWE.

Status: **Fase 1 (dalam pengerjaan)**: pekan 1–7. Jadwal lengkap ada di `rencana-perkuliahan.md`.

## Menjalankan

Situs statis, tanpa langkah build.

```
python3 -m http.server 8000
# buka http://localhost:8000
```

Uji fungsi hitung:

```
node tests/calc.test.mjs
node tests/tugas.test.mjs
node tests/blok0.test.mjs
node tests/laporan.test.mjs
node tests/material.test.mjs
node tests/simbol.test.mjs
node tests/tugas2.test.mjs
node tests/tegangan.test.mjs
node tests/sambungan.test.mjs
node tests/kekuatan-las.test.mjs
node tests/tugas4.test.mjs
node tests/fatigue.test.mjs
node tests/fraktur.test.mjs
node tests/bejana.test.mjs
node tests/tugas5.test.mjs
node tests/tugas6.test.mjs
node tests/tegangan-sisa.test.mjs
node tests/tugas7.test.mjs
node tests/rangkuman.test.mjs
```

## Struktur

| Jalur | Isi |
|---|---|
| `index.html` | Beranda dan peta materi |
| `modul/` | Halaman modul: `satuan.html`, `aljabar.html`, `gaya.html`, `penampang.html` (Blok 0), `kurva.html` (kurva σ-ε), `simbol.html` (simbol las), `sambungan.html` (desain sambungan), `kekuatan-las.html` (kekuatan las sudut), `tugas-p4.html` (lembar tugas P4), `fatigue.html` (fatigue sambungan las), `fraktur.html` (fraktur getas dan cacat), `bejana.html` (bejana tekan), `tugas-p5.html` (lembar tugas P5), `laporan-p5.html` (templat laporan P5), `tugas-p6.html` (lembar tugas P6), `laporan-p6.html` (templat laporan P6), `tegangan-sisa.html` (tegangan sisa dan distorsi), `tugas-p7.html` (proyek bejana tekan), `laporan-p7.html` (templat laporan akhir P7), `rangkuman.html` (rangkuman UTS dan UAS), `laporan-p4.html` (templat laporan P4), `tegangan.html` (lentur, geser, von Mises), `tugas-p1.html` (lembar tugas P1), `tugas-p2.html` (lembar tugas P2), `laporan-p2.html` (templat laporan P2), `laporan-p1.html` (templat laporan P1), `balok.html`, `las-sudut.html` |
| `js/calc.js` | Fungsi hitung balok dan las sudut (tanpa DOM), diuji di `tests/` |
| `js/tugas.js` | Pembangkit soal personal dari NIM, kunci analitik, dan umpan balik pemeriksa |
| `js/tugas2.js` | Soal personal P2 (pelat berlubang, Kt Peterson; balok beban titik), penilaian konvergensi dan singularitas mesh |
| `js/tegangan.js` | Tegangan lentur dan geser pada penampang, von Mises, Tresca, lingkaran Mohr, aliran geser las badan–sayap |
| `js/sambungan.js` | Geometri alur V, X, I, volume logam las per meter, throat las sudut ganda berkekuatan penuh |
| `js/kekuatan-las.js` | Metode arah dan sederhana EN 1993-1-8, sambungan tumpang, kelompok las pada braket eksentris |
| `js/p4-bersama.js` | Teks penilaian pola tegangan di las, dipakai bersama oleh lembar tugas P4 dan laporan P4 |
| `js/tugas4.js` | Soal personal P4 (sambungan tumpang, braket eksentris), kunci eksak, dan penilaian pola tegangan di las |
| `js/fraktur.js` | Faktor intensitas tegangan, ukuran cacat kritis, kurva Charpy (model), hukum Paris, FAD opsi 1 (rumus dari ingatan, perlu tinjauan) |
| `js/bejana.js` | Tegangan membran, tebal silinder dan tutup (bentuk ASME UG-27/UG-32, EN 13445-3), efisiensi sambungan, korosi |
| `js/tugas5.js` | Soal P5 dari NIM: Kt, umur dari S-N bahan (Basquin dua titik), pembanding las FAT 90, penilaian umur pita faktor 3 |
| `js/tugas6.js` | Soal P6 dari NIM: umur las tumpul dengan tiga blok beban (Miner, FAT contoh), Δσeq, keuntungan perbaikan k kelas |
| `js/tegangan-sisa.js` | Kesetimbangan tegangan sisa, ΔT luluh, masukan panas (k per proses contoh) |
| `js/tugas7.js` | Soal P7 dari NIM: bejana tekan terpadu (tebal, fatigue FAT 90, cacat kritis dengan tegangan sisa) |
| `js/rangkuman.js` | Enam soal hitung UTS dan UAS dari NIM dengan pembahasan langkah |
| `js/fatigue.js` | Parameter siklus, kurva S-N dengan kelas FAT, aturan Miner, rentang ekuivalen (contoh FAT dari literatur sekunder) |
| `js/units.js` | Konversi satuan |
| `js/section.js`, `js/gaya.js`, `js/aljabar.js` | Properti penampang, gaya dan momen, pelatih aljabar (fungsi murni, diuji) |
| `js/material.js` | Kurva tegangan-regangan, titik luluh, regangan sisa, batang tarik (data tipikal ilustrasi) |
| `js/simbol.js` | Model simbol las ISO 2553 dan AWS A2.4: teks pada simbol, pembacaan, konversi, pembangkit soal |
| `js/p2-bersama.js` | Grafik mesh, teks penilaian, dan lencana yang dipakai bersama oleh lembar tugas P2 dan laporan P2 |
| `js/laporan.js` | Konvergensi mesh, hitungan kata, dan pemeriksaan kelengkapan laporan |
| `js/*-ui.js` | Kode antarmuka tiap modul |
| `js/ui.js` | Pembantu antarmuka (format angka, kuis) |
| `css/style.css` | Gaya, mendukung mode gelap dan HP |

## Catatan materi

- `panduan-dosen.md`: panduan singkat untuk dosen (alur tinjauan, uji lab SolidWorks, kebijakan yang perlu diputuskan).
- `tinjauan-dosen.md`: daftar periksa tinjauan dosen (89 butir). Dibuat dari `tinjauan/butir.json` dengan `node tinjauan/buat.mjs md`.
- `rencana-perkuliahan.md`: jadwal 14 pekan (4 sesi teori dan 5 sesi praktikum per pekan) dan peran web.
- `outline-iwe-kekuatan-struktur.md`: outline Modul 3 IWE dari IAB-252r6-26 Part 1.
- `materi-iwe-kekuatan-struktur-referensi-publik.md`: materi per subjek dari referensi publik, bukan silabus resmi IAB-252.

Situs ini alat belajar. Hasil hitungannya bukan pengganti perhitungan desain resmi menurut standar yang berlaku.
