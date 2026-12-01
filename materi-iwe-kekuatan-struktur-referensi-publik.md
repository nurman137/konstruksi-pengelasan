# Materi per Subjek: Kekuatan dan Struktur Pengelasan (Modul 3 IWE)

> **Penting:** Dokumen ini **bukan** silabus resmi IAB-252. Silabus rinci ada di IAB-252 Part 2, yang tidak dipublikasikan. Kerangka subjek (3.1 sampai 3.11) dan jam mengikuti IAB-252r6-26 Part 1 (lihat `outline-iwe-kekuatan-struktur.md`). Isi per subjek disusun dari pengetahuan teknik umum dan standar publik, sehingga bisa berbeda dari materi kursus. Rumus, faktor, dan nilai FAT di bawah ini adalah gambaran. Selalu ambil nilai final dari edisi standar yang berlaku dan dari materi ANB.

Standar acuan utama:
- ISO 9692-1/-2/-3 (persiapan sambungan), ISO 2553 (simbol las), ISO 5817 (tingkat mutu cacat).
- EN 1993-1-8 (sambungan baja), EN 1993-1-9 dan IIW *Recommendations for Fatigue Design of Welded Joints and Components* (fatigue), EN 1999-1-1 (aluminium).
- EN 13445-3 dan ASME BPVC Sec. VIII Div. 1 (bejana tekan), BS 7910 (fitness-for-purpose).

---

## 3.1 Basic theory of structural systems (4 jam)

- Gaya, resultan, dan penguraian gaya. Momen dan kopel.
- Kesetimbangan: ΣFx = 0, ΣFy = 0, ΣM = 0.
- Tumpuan (sendi, rol, jepit) dan jumlah reaksi.
- Sistem statis tertentu dan statis tak tentu. Dampak pengelasan: kekakuan sambungan menentukan distribusi gaya.
- Gaya dalam: normal (N), geser (V), momen lentur (M). Diagram SFD dan BMD untuk balok sederhana dan kantilever.
- Rangka batang (*truss*) dan portal (*frame*): metode titik buhul dan potongan.

## 3.2 Fundamentals of the strength of materials (6 jam)

- Tegangan normal σ = F/A, tegangan geser τ = V/A, regangan ε = ΔL/L.
- Kurva tegangan-regangan: batas proporsional, luluh (Re atau ReH), kekuatan tarik (Rm), keuletan. Hukum Hooke σ = Eε (baja E ≈ 210 GPa, aluminium ≈ 70 GPa).
- Lentur σ = M·y/I. Geser pada balok τ = V·Q/(I·b). Torsi.
- Sifat penampang: luas, momen inersia I, modulus penampang W.
- Tegangan kombinasi dan kriteria luluh von Mises: σv = √(σ² + 3τ²).
- Faktor keamanan dan konsep tegangan izin versus *limit state*.
- Tekuk (*buckling*) kolom dan pelat (pengantar).

## 3.3 Joint design for welding and brazing (4 jam)

- Tipe sambungan: tumpul (*butt*), T, sudut (*corner*), tumpang (*lap*), tepi, silang (*cruciform*).
- Tipe alur: I (*square*), V, X, U, J, K. Parameter: sudut bevel (umumnya sekitar 60° untuk V), celah akar, tinggi akar (*root face*), pelat penahan (*backing*).
- Las penetrasi penuh dan sebagian. Las sudut, las sumbat, dan las tombol.
- Pemilihan tipe sambungan menurut ISO 9692 (baja, proses SAW, aluminium).
- Aspek rancang: akses las, posisi las, simetri untuk mengurangi distorsi, menghindari pertemuan banyak las di satu titik, transisi ketebalan bertahap, menghindari las di zona tegangan tinggi.
- Tingkat mutu las menurut ISO 5817 (B, C, D).
- Patri (*brazing*): sambungan tumpang, celah kapiler sempit (orde 0,05 sampai 0,2 mm), panjang tumpang beberapa kali ketebalan, kebersihan permukaan, fluks.

## 3.4 Basics of weld design (6 jam)

- Simbol las ISO 2553: garis panah, garis referensi, garis identifikasi. Perbedaan ukuran leg (z) dan tebal throat (a).
- Tebal efektif las sudut a ≈ 0,7 × z (untuk las sudut sama kaki). Panjang efektif dikurangi pada ujung las dan kawah.
- Tebal efektif las tumpul penetrasi penuh = tebal pelat yang lebih tipis.
- Tegangan pada throat: σ⊥, τ⊥, τ∥ (metode arah).
- Dua cara cek kekuatan las sudut pada EN 1993-1-8:
  - **Metode arah:** √(σ⊥² + 3(τ⊥² + τ∥²)) ≤ fu / (βw·γM2) dan σ⊥ ≤ fu / γM2.
  - **Metode sederhana:** gaya per satuan panjang ≤ fvw,d · a, dengan fvw,d = fu / (√3 · βw · γM2).
- Kelompok las dan beban eksentrik: sifat penampang las (metode garis), geser dan lentur gabungan.
- Pemilihan logam las: kekuatan logam las (*matching* atau *undermatching*) terhadap logam induk.

**Contoh hitung (metode sederhana, EN 1993-1-8):** dua las sudut sejajar beban, leg z = 6 mm, a ≈ 4,24 mm, panjang efektif 100 mm tiap las, baja S355 (fu = 470 MPa, βw = 0,9, γM2 = 1,25).
- fvw,d = 470 / (1,732 × 0,9 × 1,25) ≈ 241 MPa.
- Kapasitas per mm las = 241 × 4,24 ≈ 1.023 N/mm.
- Kapasitas total = 2 × 100 mm × 1.023 N/mm ≈ **205 kN**.

## 3.5 Behaviour of welded structures under different types of loading (4 jam)

- Jenis beban: statis, dinamis, impak, siklik, termal.
- Mode kegagalan: runtuh plastis, patah getas, fatigue, tekuk, *creep* (suhu tinggi), korosi tegangan.
- Pengaruh suhu: suhu transisi ulet-getas, baja untuk suhu rendah, penurunan kekuatan pada suhu tinggi.
- Pengaruh pengelasan: konsentrasi tegangan pada ujung las (*weld toe*) dan akar, cacat las, tegangan sisa, perubahan sifat di HAZ.
- *Lamellar tearing* pada sambungan dengan tegangan arah ketebalan.
- Jenis las dan kemampuannya: las tumpul penetrasi penuh versus las sudut pada beban dinamis.

## 3.6 Design of welded structures with predominantly static loading (8 jam)

- Pendekatan desain: tegangan izin (AWS D1.1/AISC ASD) dan *limit state* (EN 1993, AISC LRFD). Contoh LRFD AISC: ϕ = 0,75 untuk las sudut, Fnw = 0,60·FEXX.
- Kombinasi beban dan faktor beban parsial.
- Desain sambungan: balok-kolom, sambungan tumpang, plat penyambung, sambungan T, rusuk penegar.
- Pengecekan *matching* logam las, ketahanan zona HAZ, dan efek tebal pelat.
- Pemilihan material menurut kekuatan dan suhu (grade baja, kelas kekuatan tumbukan).
- Persyaratan fabrikasi dan eksekusi, misalnya EN 1090 dan AWS D1.1.

## 3.7 Behaviour of welded structures under cyclic loading (8 jam)

- Mekanisme: inisiasi retak di ujung las atau akar, perambatan stabil, patahan akhir. Ciri permukaan patah: tanda pantai (*beach marks*), striasi.
- Parameter: rentang tegangan Δσ, rasio tegangan R, jumlah siklus N, spektrum beban.
- Pada las, **rentang tegangan** (bukan tegangan rata-rata) yang dominan, karena tegangan sisa tarik mendekati luluh.
- Kurva S-N: N = C / Δσᵐ, dengan m ≈ 3 untuk tegangan normal.
- Faktor pengaruh: geometri las, konsentrasi tegangan (Kt), cacat dan takik, tebal pelat, tegangan sisa, lingkungan korosif.
- Kekuatan lelah baja kekuatan tinggi pada las **tidak** jauh lebih besar dari baja biasa.
- Hubungan dengan cacat: ISO 5817 dan efek undercut, kurang penetrasi, dan sisa slag.

## 3.8 Design of cyclic loaded welded structures (8 jam)

- Pendekatan IIW:
  - Tegangan nominal dan kelas detail FAT (kekuatan lelah karakteristik pada 2 × 10⁶ siklus, probabilitas bertahan 95%).
  - *Hot-spot stress* dan *effective notch stress*.
  - Mekanika fraktur untuk perambatan retak.
- Penggunaan S-N: N = 2 × 10⁶ × (FAT / Δσ)³ untuk amplitudo konstan.
- Amplitudo variabel: akumulasi kerusakan Palmgren-Miner, ΣNi/Ni ≤ 1 (dengan faktor keamanan).
- Contoh urutan besaran FAT (cek tabel IIW untuk nilai tepat): las tumpul diratakan ≈ 112, las tumpul *as-welded* ≈ 90, sambungan silang pembawa beban (kritis di akar) jauh lebih rendah.
- Metode perbaikan umur lelah:
  - Penggerindaan atau transisi ujung las.
  - TIG dressing (peleburan ulang ujung las).
  - *Hammer*, *needle peening*, HFMI/UIT.
  - Kontrol profil las (las yang cekung, transisi halus).
  - Pengurangan tegangan sisa (perlakuan panas) hanya efektif dalam kondisi tertentu.
- Prinsip desain: hindari konsentrasi tegangan, las kontinu, penutupan alur, hindari las di tepi pelat, perhatikan arah beban terhadap las.

**Contoh:** detail FAT 80 dengan Δσ = 100 MPa → N = 2 × 10⁶ × (80/100)³ ≈ 1,0 × 10⁶ siklus.

## 3.9 Design of welded pressure equipment (6 jam)

- Regulasi dan kode: PED 2014/68/EU, EN 13445, ASME VIII, dan kode nasional.
- Beban desain: tekanan desain, suhu desain, beban eksternal, korosi tambahan.
- Tebal minimum silinder (tegangan sirkumferensial dominan). Bentuk umum: ASME UG-27: t = P·R / (S·E − 0,6·P). EN 13445: e = p·Di / (2·f·z − p).
- Efisiensi sambungan (E atau z): bergantung pada tingkat pemeriksaan NDT (misalnya 1,0 / 0,85 / 0,70).
- Kategori sambungan las (longitudinal, sirkumferensial, nozzle) dan persyaratan masing-masing.
- Bukaan (nozzle) dan kompensasi penguat. Tutup elips dan torisferis.
- Pemilihan material dan uji tumbukan pada suhu desain minimum.
- Perlakuan panas pasca las (PWHT) dan uji hidrostatik.

## 3.10 Design of aluminium alloys structures (4 jam)

- Sifat: densitas sekitar sepertiga baja, modulus elastis sekitar sepertiga, ekspansi termal sekitar dua kali baja.
- Paduan: seri 5xxx (non-heat-treatable) dan 6xxx (heat-treatable) yang umum untuk struktur las.
- **Pelunakan HAZ:** kekuatan di HAZ turun (terutama paduan heat-treatable). Desain memakai faktor reduksi HAZ (EN 1999-1-1).
- Kekakuan lebih rendah, sehingga lendutan sering jadi penentu desain.
- Fatigue: kelas detail untuk aluminium lebih rendah daripada baja untuk detail yang sama.
- Persiapan sambungan: ISO 9692-3. Pengaruh oksida, porositas, dan retak panas.
- Perbedaan dengan baja: tidak ada transisi ulet-getas yang tajam, tetapi perlu perhatian pada korosi galvanik dan retak panas.

## 3.11 Introduction to fracture mechanics (4 jam)

- Perilaku patah getas versus ulet. Peran suhu, laju regangan, dan kekangan (ketebalan).
- Mekanika fraktur linear-elastis (LEFM): faktor intensitas tegangan K = Y·σ·√(π·a). Patah terjadi jika K ≥ KIc.
- Mekanika fraktur elastis-plastis (EPFM): J-integral dan CTOD (δ).
- Perambatan retak fatigue: hukum Paris da/dN = C·ΔKᵐ.
- Pengujian: Charpy V, CTOD (BS 7448 / ISO 15653), J-R, KIc.
- Fitness-for-purpose: BS 7910 dan API 579 (diagram penilaian kegagalan, FAD), ukuran cacat yang dapat diterima.
- Tegangan sisa harus dimasukkan dalam penilaian.

**Contoh:** retak panjang a = 5 mm, σ = 200 MPa, Y = 1 → K = 200 × √(π × 0,005) ≈ **25 MPa√m**.

---

## Topik terkait (modul lain)

- **2.7 Fractures and different kinds of fractures (4 jam):** patah ulet dan getas, patah belah (*cleavage*), patah lelah, patah creep, tes Charpy dan suhu transisi, pengaruh takik dan ketebalan.
- **2.6 Cracking phenomena in welded joints (8 jam):** retak panas, retak dingin (hidrogen), retak ulang panas (*reheat*), *lamellar tearing*.
- **4.3 Residual stresses and distortion (6 jam):** penyebab (ekspansi dan kontraksi lokal), distribusi tegangan sisa pada las tumpul dan sudut, jenis distorsi (susut melintang dan memanjang, angular, tekuk), pengendalian (urutan las, jig, *pre-setting*, input panas rendah), dan pereduksian (PWHT, *peening*).

## Sumber untuk dicek ulang

- ISO 9692, ISO 2553, ISO 5817 (ISO.org).
- EN 1993-1-8, EN 1993-1-9, EN 1999-1-1 (Eurocode).
- IIW Doc. XIII-2460-13 / XV-1440-13, *Recommendations for Fatigue Design of Welded Joints and Components* (A. Hobbacher).
- BS 7910 dan API 579-1/ASME FFS-1.
- EN 13445-3, ASME BPVC Section VIII Div. 1.
