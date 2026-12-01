# Rencana Perkuliahan: Desain dan Konstruksi Pengelasan

Mengacu pada Modul 3 *Construction and Design* IWE (IAB-252r6-26 Part 1) dan kondisi kelas:
- Semester 3, Prodi Pengelasan. Kemampuan hitung masih terbatas.
- 14 pekan kuliah + 2 pekan asesmen (UTS setelah pekan 7, UAS setelah pekan 14).
- 9 sesi tatap muka per pekan, 35 menit per sesi, di lab komputer (1 PC per mahasiswa, SolidWorks tersedia).
- 9 sesi = **4 teori + 5 praktikum**. Total 56 sesi teori dan 70 sesi praktikum (126 sesi, sekitar 73,5 jam).
- Praktikum SolidWorks mencakup FEM statis dan fatigue sederhana, dengan laporan praktikum.

## Peran web

Web tidak menggantikan SolidWorks. Web menambal kelemahan hitung di sekitar praktikum:

1. **Lembar tugas personal:** angka praktikum dibangkitkan dari NIM, sehingga tiap mahasiswa berbeda.
2. **Prediksi sebelum FEM:** hitungan tangan dikerjakan dulu, sebelum menjalankan SolidWorks.
3. **Pemeriksa hasil:** membandingkan hitungan tangan dan hasil SolidWorks dengan kunci, disertai petunjuk penyebab selisih (satuan, mesh, singularitas).
4. **Templat laporan:** tabel verifikasi dan pertanyaan panduan.
5. **Komponen visual teori:** simulator balok, kalkulator las sudut, dan seterusnya.

## Siklus praktikum (5 sesi)

| Sesi | Kegiatan |
|---|---|
| 1 | Pra-praktikum di web: hitungan tangan dengan angka pribadi dan prediksi |
| 2–3 | Modeling dan setup FEM di SolidWorks |
| 4 | Jalankan, uji konvergensi mesh, bandingkan dengan hitungan tangan |
| 5 | Laporan terpandu: tabel verifikasi dan analisis selisih |

Modul praktikum 10 sesi berisi dua siklus untuk dua kasus berurutan.

## Jadwal 14 pekan

| Pekan | Teori (4 sesi) | Praktikum (5 sesi) |
|---|---|---|
| 1 | Blok 0: satuan, gaya, aljabar | **P0** Literasi hitung dan penyegaran SolidWorks |
| 2 | Blok 0 (2), 3.1 gaya dan tumpuan (2) | P0: properti penampang, satuan di SolidWorks |
| 3 | 3.1 diagram geser dan momen (3), 3.2 tegangan (1) | **P1** Balok statis: hitung tangan lalu FEM |
| 4 | 3.2 tegangan, regangan, kurva σ-ε | P1 lanjut dan laporan |
| 5 | 3.2 lentur, geser, von Mises (2), 3.3 (2) | **P2** Konvergensi mesh dan singularitas tegangan |
| 6 | 3.3 (2), 3.4 simbol las (2) | P2 lanjut dan laporan |
| 7 | 3.4 throat dan tegangan pada las | **P3** Pemodelan sambungan las 3D dan gambar |
| **UTS** | | |
| 8 | 3.5 (2), 3.6 desain statis (2) | **P4** Kekuatan las: FEM dibanding kalkulator las sudut |
| 9 | 3.6 desain statis | P4 lanjut dan laporan |
| 10 | 3.7 perilaku beban siklik | **P5** Konsentrasi tegangan dan fatigue dasar (S-N) |
| 11 | 3.8 desain beban siklik | P5 lanjut dan laporan |
| 12 | 3.8 (1), 3.11 fraktur (3) | **P6** Fatigue sambungan las dan perbaikan geometri |
| 13 | 3.11 (2), 3.9 bejana tekan (2) | P6 lanjut dan laporan |
| 14 | 3.10 (1), 4.3 (2), studi kasus (1) | **P7** Proyek terpadu dan laporan akhir |
| **UAS** | | |

Alokasi sesi teori per subjek: Blok 0 = 6, 3.1 = 5, 3.2 = 7, 3.3 = 4, 3.4 = 6, 3.5 = 2, 3.6 = 6, 3.7 = 4, 3.8 = 5, 3.11 = 5, 3.9 = 2, 3.10 = 1, 4.3 = 2, studi kasus = 1 (total 56).

Alokasi sesi praktikum: P0 = 10, P1 = 10, P2 = 10, P3 = 5, P4 = 10, P5 = 10, P6 = 10, P7 = 5 (total 70).

## Pelajaran yang ditonjolkan di praktikum

- **Singularitas tegangan:** pada sudut tajam atau beban titik, tegangan naik terus saat mesh dihaluskan. Penting untuk membahas ujung las.
- **Fatigue SolidWorks versus fatigue las:** analisis fatigue di SolidWorks umumnya memakai kurva S-N material, sedangkan umur lelah sambungan las ditentukan oleh detail las (kelas FAT menurut IIW). Praktikum P6 membandingkan keduanya. Kemampuan fatigue pada versi SolidWorks yang dipakai perlu dicek dengan dosen praktikum.

## Prioritas pembangunan web

1. Lembar tugas personal dan pemeriksa hasil.
2. Pra-praktikum dan templat laporan.
3. Blok 0 (jembatan hitung).
4. Komponen visual teori (simbol las, kurva σ-ε, S-N).
5. Opsional: FEM 2D mini dan penampil 3D di web, untuk konsep mesh dan singularitas.

Urutan pengerjaan mengikuti kalender: Fase 1 mencakup pekan 1–7 (sampai UTS), Fase 2 mencakup pekan 8–14.

## Catatan

- Soal personal berbasis NIM dihitung di browser, sehingga mahasiswa yang berniat bisa membaca kuncinya dari kode. Ini cukup untuk tujuan belajar dan mengurangi salin-tempel antarmahasiswa, tetapi bukan pengaman ujian. Untuk ujian yang aman, jawaban perlu diperiksa di sisi server.
- Hasil hitungan di situs ini alat belajar, bukan pengganti perhitungan desain resmi.
