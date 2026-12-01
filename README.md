# Desain dan Konstruksi Pengelasan

Web pembelajaran interaktif untuk mata kuliah Desain dan Konstruksi Pengelasan (Prodi Pengelasan), mengacu pada Modul 3 *Construction and Design* IWE.

Status: **Fase 0** (kerangka dan dua modul percontohan).

## Menjalankan

Situs statis, tanpa langkah build.

```
python3 -m http.server 8000
# buka http://localhost:8000
```

Uji fungsi hitung:

```
node tests/calc.test.mjs
```

## Struktur

| Jalur | Isi |
|---|---|
| `index.html` | Beranda dan peta materi |
| `modul/` | Halaman modul (`balok.html`, `las-sudut.html`) |
| `js/calc.js` | Fungsi hitung murni (tanpa DOM), diuji di `tests/` |
| `js/ui.js` | Pembantu antarmuka (format angka, kuis) |
| `css/style.css` | Gaya, mendukung mode gelap dan HP |

## Catatan materi

- `outline-iwe-kekuatan-struktur.md`: outline Modul 3 IWE dari IAB-252r6-26 Part 1.
- `materi-iwe-kekuatan-struktur-referensi-publik.md`: materi per subjek dari referensi publik, bukan silabus resmi IAB-252.

Situs ini alat belajar. Hasil hitungannya bukan pengganti perhitungan desain resmi menurut standar yang berlaku.
