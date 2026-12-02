# Panduan singkat untuk dosen

Panduan ini membantu Anda memeriksa web belajar **Desain dan Konstruksi Pengelasan** sebelum dipakai mahasiswa. Seluruh isi web disusun dari referensi publik dan ingatan, belum diperiksa ahli. Tujuan Anda ada dua: **memastikan rumus dan angka benar**, dan **memastikan langkah SolidWorks sesuai dengan yang ada di lab**.

Perkiraan waktu: tinjauan web sekitar 2 sampai 3 jam (bisa dicicil), uji lab sekitar 1 jam per praktikum.

## Alur kerja

1. **Tinjau butir prioritas tinggi** (sekitar 1,5 jam). Buka daftar periksa interaktif, tandai tiap butir *Sesuai* atau *Perlu perbaikan*, tulis catatan.
2. **Uji langkah SolidWorks di lab** (P1, P2, P4, P5, P6). Pakai satu NIM contoh dan ikuti lembar tugas.
3. **Kirim hasil**: tombol *Salin ringkasan* di daftar periksa menyalin semua butir *Perlu perbaikan* beserta catatan. Tempelkan ke pesan, saya perbaiki web dan daftarnya.
4. **Putuskan kebijakan** (butir U5, U6, LR1, LS1, LT1, LA1): batas minimum kata laporan, toleransi pemeriksa, dan pemakaian soal NIM.

Daftar periksa: <https://claude.ai/artifact/UFrTiDmfBgJoxePQv51gpJ>. Versi teks ada di `tinjauan-dosen.md`. Isian tersimpan di browser yang dipakai.

## 1. Urutan tinjauan (32 butir prioritas tinggi)

Kerjakan menurut kelompok ini. Butir sedang dan rendah bisa menyusul.

| Kelompok | Butir | Yang diperiksa |
|---|---|---|
| Cakupan dan kode | U1, U2 | Jadwal 14 pekan cocok dengan RPS. Cakupan topik cocok dengan silabus IWE (IAB-252 Part 2 tidak publik, jadi saya tidak membacanya). |
| Rumus las sudut dan statis | L1, L2, KL1, KL3, T3 | Nilai fu dan βw, rumus fvw,d, metode arah, braket eksentris, ukuran las badan-sayap. |
| Bahan | K1, K2 | Data tipikal S355, S690, aluminium 6082-T6 dan nilai HAZ-nya. |
| Simbol dan sambungan | Y1, Y2, SB1, SB3 | Bentuk simbol ISO 2553, angka persiapan alur (contoh, bukan tabel ISO 9692-1), klaim penetrasi penuh sama kuat. |
| Fatigue | FT1, FT2, TS1, TS2, TT1 | Kelas FAT 112, 90, 80, bentuk kurva S-N, kurva Basquin P5, keuntungan perbaikan k kelas. |
| Fraktur | FR1, FR2, FR3 | K = Yσ√(πa), konstanta Paris, kurva FAD opsi 1. |
| Bejana tekan | BJ1, BJ2 | Rumus ASME UG-27 dan UG-32, efisiensi sambungan 1,0 / 0,85 / 0,70, S contoh 138 MPa. |
| Tegangan sisa | TX1, TX2 | Tarik sisa mendekati luluh, masukan panas dan efisiensi termal per proses. |
| Proyek terpadu | TY1 | Penyederhanaan P7: tegangan sisa setinggi luluh ditambahkan pada σ, bukan prosedur BS 7910. |
| Uji lab | TP1, TQ1, TQ2, TQ3, TR1, TR2 | Lihat bagian 2. |

**Angka yang paling berisiko salah** (nilai dari literatur sekunder atau ingatan, jadi periksa dulu):
- Kelas FAT 112, 90, 80 (FT1, TT1). Edisi IIW berbeda ada yang memberi 125 untuk las tumpul digerinda.
- Konstanta Paris C = 5,21·10⁻¹³, m = 3 dan konstanta FAD (FR2, FR3).
- Efisiensi termal MMA 0,8, SAW 1,0, MAG 0,8, TIG 0,6 (TX2).
- Angka alur sambungan: sudut apit 60°, celah akar 2 mm (SB1).
- Keuntungan perbaikan satu kelas FAT sebesar 10^(1/20) (FT, TT1).

## 2. Uji langkah SolidWorks di lab

Belum satu pun langkah SolidWorks diuji di versi yang dipakai kampus. Gunakan NIM contoh, misalnya `2301001`, dan buka lembar tugasnya. Catat apakah langkah bisa diikuti persis, nama menu yang berbeda, dan apakah angka FEM masuk pita yang dinilai pemeriksa.

| Praktikum | Lembar tugas | Uji ini | Butir |
|---|---|---|---|
| P1 | `modul/tugas-p1.html` | Satuan MMGS, tumpuan sendi dan rol, beban titik, baca tegangan serat bawah tengah. Hasil dalam toleransi 1% reaksi, 10% tegangan, 5% lendutan. | TP1, TP2 |
| P2 | `modul/tugas-p2.html` | Pelat berlubang: tegangan maksimum benar-benar di tepi lubang. Beban titik memunculkan singularitas von Mises. Pita 8% terhadap Kt. | TQ1, TQ2, TQ3, TQ5 |
| P4 | `modul/tugas-p4.html` | Las sebagai badan terpisah dengan kontak Bonded. Tengah las stabil dan ujung las naik terus saat mesh dihaluskan. Rentang wajar 0,4 sampai 1,3 kali nominal. | TR1, TR2, TR3 |
| P5 | `modul/tugas-p5.html` | Studi fatigue: kurva S-N dua titik bisa dimasukkan, event beban R = −1, umur masuk pita faktor 3. | TS1, TS3 |
| P6 | `modul/tugas-p6.html` | Reaksi dan tegangan nominal jauh dari las (toleransi 1% dan 5%). Kaki las tajam: tegangan naik terus. | TT3 |

Catatan: jika hasil FEM kampus konsisten di luar pita, beri tahu saya, dan toleransi atau teks petunjuk akan saya sesuaikan.

## 3. Kebijakan yang perlu Anda putuskan

- **Soal personal NIM** dihitung di browser, jadi kunci bisa terbaca mahasiswa yang berniat. Dipakai untuk latihan dan laporan, bukan ujian bernilai (U6, RK1).
- **Batas minimum kata** pada laporan (15 sampai 50 kata per bagian) dan toleransi pemeriksa. Apakah sesuai aturan jurusan (U5)?
- **Penyalinan otomatis** angka dari lembar tugas ke laporan (LR1, LS1, LT1, LA1): apakah sesuai kebijakan laporan?
- **Angka resmi tabel standar** (ISO 9692-1, kelas FAT IIW): apakah dimasukkan ke web? Perhatikan hak cipta standar (SB1, FT1).
- **Kode yang diajarkan**: web memakai EN 1993-1-8 dan ISO. Bila program memakai SNI 1729, AISC 360, atau AWS D1.1, beri tahu agar rumus disesuaikan (U3).

## 4. Setelah tinjauan

Kirim ringkasan hasil, lalu saya akan:
1. Memperbaiki rumus, angka, dan teks yang Anda tandai.
2. Menyesuaikan toleransi pemeriksa dan petunjuk SolidWorks sesuai hasil uji lab.
3. Memperbarui daftar periksa dan menerbitkan ulang web.

Setelah web bersih dari butir prioritas tinggi, web siap dipakai mahasiswa.
