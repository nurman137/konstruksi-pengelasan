# Daftar periksa tinjauan dosen

Dibuat otomatis dari `tinjauan/butir.json` (jangan diedit langsung; ubah berkas sumbernya lalu jalankan `node tinjauan/buat.mjs md`).

Total **89 butir**: 32 prioritas tinggi, 44 sedang, 13 rendah.
Prioritas mengikuti risiko mengajarkan sesuatu yang keliru: **tinggi** berarti angka, rumus, atau langkah yang belum diverifikasi dan langsung dipakai mahasiswa.

Cara memakai: untuk tiap butir tandai **Sesuai** atau **Perlu perbaikan**, dan tulis catatan bila perlu.

## Umum

- [ ] **U1** (Tinggi) Jadwal 14 pekan dan alokasi sesi (4 teori + 5 praktikum per pekan, total 126 sesi) cocok dengan RPS dan kalender akademik.
  - Di mana: rencana-perkuliahan.md; beranda, bagian Jadwal
  - Rujukan: RPS mata kuliah
- [ ] **U2** (Tinggi) Cakupan topik per subjek dibandingkan dengan silabus rinci IWE. IAB-252 Part 2 tidak dipublikasikan, jadi isi per subjek disusun dari referensi publik. Dosen yang memiliki akses diminta mencocokkannya.
  - Di mana: outline-iwe-kekuatan-struktur.md; materi-iwe-kekuatan-struktur-referensi-publik.md
  - Rujukan: IAB-252r6-26 Part 2 (via ANB atau penyelenggara kursus)
- [ ] **U3** (Sedang) Kode yang diajarkan untuk perhitungan las dan baja. Situs memakai EN 1993-1-8 (metode sederhana) dan konvensi ISO. Jika program memakai SNI 1729, AISC 360, atau AWS D1.1, rumus dan faktornya perlu disesuaikan.
  - Di mana: Modul Las sudut, Tegangan (bagian las), Materi referensi
  - Rujukan: Standar yang berlaku di prodi
- [ ] **U4** (Sedang) Tingkat kesulitan, urutan, dan bahasa cocok untuk mahasiswa semester 3 yang lemah hitungan. Istilah Inggris dipertahankan (throat, leg, fatigue, mesh).
  - Di mana: Seluruh modul
  - Rujukan: Pengalaman dosen di kelas
- [ ] **U5** (Sedang) Kebijakan laporan: batas minimum kata (15 sampai 40 kata per bagian), toleransi pemeriksa, dan pernyataan integritas sesuai aturan jurusan.
  - Di mana: Templat laporan P1, P2, dan P4; Lembar tugas P1, P2, dan P4
  - Rujukan: Aturan akademik jurusan
- [ ] **U6** (Rendah) Soal personal berbasis NIM dihitung di browser, sehingga kuncinya bisa dibaca mahasiswa yang berniat. Setujui penggunaan hanya untuk latihan dan laporan, bukan ujian bernilai.
  - Di mana: Lembar tugas P1 dan P2
  - Rujukan: Kebijakan ujian

## Satuan dan rasa angka

- [ ] **S1** (Rendah) Faktor konversi (1 kgf = 9,80665 N; 1 kg/cm² = 98.066,5 Pa), tabel set satuan konsisten, dan 4 soal rasa angka (S355 = 355 MPa; E baja = 210 GPa).
  - Di mana: modul/satuan.html
  - Rujukan: Tabel konversi SI

## Aljabar untuk rumus teknik

- [ ] **A1** (Rendah) Langkah memutar lima rumus (σ = F/A, M = F·d, σ = M/W, a = z/√2, F = fvw·a·l) dan cek satuannya. Angka fvw 200 dan 240 MPa pada soal hanya contoh.
  - Di mana: modul/aljabar.html
  - Rujukan: Buku aljabar atau mekanika teknik
- [ ] **A2** (Rendah) Bagian rasa proporsi: W ∝ b·h², I ∝ b·h³, lendutan ∝ L³/I.
  - Di mana: modul/aljabar.html, bagian 4
  - Rujukan: Mekanika bahan

## Gaya, momen, dan kesetimbangan

- [ ] **G1** (Rendah) Komponen dan resultan gaya, jungkat-jungkit, dan konvensi momen (searah jarum jam positif).
  - Di mana: modul/gaya.html
  - Rujukan: Statika

## Properti penampang A, I, W

- [ ] **PN1** (Sedang) Rumus A, I, W untuk persegi panjang, tabung persegi, dan profil I las, termasuk I = (bf·h³ − (bf − tw)·hw³)/12.
  - Di mana: modul/penampang.html; js/section.js
  - Rujukan: Tabel properti penampang
- [ ] **PN2** (Sedang) Catatan bahwa angka di sini sama dengan yang dihitung SolidWorks lewat menu Evaluate > Section Properties. Nama menu dan kesamaan hasilnya perlu dicek di versi SolidWorks lab.
  - Di mana: modul/penampang.html, catatan kaki
  - Rujukan: SolidWorks di lab

## Simulator balok

- [ ] **B1** (Rendah) Reaksi, diagram gaya geser dan momen, dan rumus Mmaks = P·a·b/L untuk beban titik.
  - Di mana: modul/balok.html
  - Rujukan: Statika

## Kalkulator las sudut

- [ ] **L1** (Tinggi) Nilai fu dan βw (S235: 360 MPa dan 0,8; S275: 430 MPa dan 0,85; S355: 470 MPa dan 0,9) dan γM2 = 1,25.
  - Di mana: js/calc.js; modul/las-sudut.html
  - Rujukan: EN 1993-1-8 Tabel 4.1; EN 10025-2
- [ ] **L2** (Tinggi) Rumus metode sederhana fvw,d = fu/(√3·βw·γM2) dan kapasitas = fvw,d·a·l, serta a = z/√2 untuk las sama kaki.
  - Di mana: js/calc.js; modul/las-sudut.html
  - Rujukan: EN 1993-1-8 pasal 4.5.3.3
- [ ] **L3** (Sedang) Batas minimum yang dipakai sebagai peringatan: throat ≥ 3 mm, dan panjang efektif ≥ yang terbesar antara 30 mm dan 6·a.
  - Di mana: js/calc.js
  - Rujukan: EN 1993-1-8 pasal 4.5.1 dan 4.5.2

## Kurva tegangan-regangan

- [ ] **K1** (Tinggi) Data tipikal bahan: S355 (E 210 GPa, Re 355, Rm 510, regangan patah 22%), S690 (Rp0,2 690, Rm 800, 14%), aluminium 6082-T6 (E 70 GPa, Rp0,2 260, Rm 310, 10%).
  - Di mana: js/material.js
  - Rujukan: EN 10025-2/-6; EN 1999-1-1; sertifikat material
- [ ] **K2** (Tinggi) Nilai aluminium 6082-T6 di HAZ setelah las (Rp0,2 125 MPa, Rm 185 MPa, regangan 12%) dan klaim bahwa kekuatan turun hingga sekitar separuh.
  - Di mana: js/material.js; modul/kurva.html
  - Rujukan: EN 1999-1-1 tabel sifat HAZ
- [ ] **K3** (Sedang) Bentuk kurva adalah model rumus (dataran luluh, pengerasan, necking; Ramberg–Osgood dengan n = 20 dan 9), bukan data uji tarik. Apakah cukup sebagai ilustrasi, atau sebaiknya diganti kurva uji nyata dari laboratorium prodi.
  - Di mana: js/material.js
  - Rujukan: Uji tarik di lab bahan
- [ ] **K4** (Sedang) Klaim bahwa FEM statis linear SolidWorks tidak mengenal luluh, dan saran selalu membandingkan hasil dengan Re atau Rp0,2.
  - Di mana: modul/kurva.html, bagian Kaitannya dengan FEM
  - Rujukan: Dokumentasi SolidWorks Simulation

## Simbol las

- [ ] **Y1** (Tinggi) Bentuk simbol dasar: segitiga las sudut dengan kaki tegak di kiri; V dan U dengan ujung terbuka menempel pada garis (V ganda tampak seperti belah ketupat); alur I berupa dua garis sejajar.
  - Di mana: modul/simbol.html; js/simbol-ui.js
  - Rujukan: ISO 2553; AWS A2.4
- [ ] **Y2** (Tinggi) ISO 2553 sistem A: simbol sisi panah pada garis utuh, sisi lain pada garis putus-putus. Posisi simbol di atas atau di bawah garis pada gambar disederhanakan dan perlu dicek terhadap standar.
  - Di mana: modul/simbol.html
  - Rujukan: ISO 2553
- [ ] **Y3** (Sedang) AWS A2.4: sisi panah di bawah garis referensi, sisi lain di atas; ukuran di kiri, panjang-pitch di kanan; pitch diukur pusat ke pusat.
  - Di mana: modul/simbol.html; js/simbol.js
  - Rujukan: AWS A2.4
- [ ] **Y4** (Sedang) ISO: huruf a atau z diikuti angka di kiri, n × l (e) di kanan dengan (e) sebagai celah antar segmen, dan s untuk kedalaman alur. Konversi p = l + e antara ISO dan AWS.
  - Di mana: js/simbol.js
  - Rujukan: ISO 2553
- [ ] **Y5** (Sedang) Tanda tambahan: lingkaran las keliling, bendera las lapangan (diarahkan ke ekor), tanda kontur rata, cembung, dan cekung, serta ekor berisi proses (ISO 4063: 111 las busur manual, 135 MAG, 141 TIG).
  - Di mana: modul/simbol.html
  - Rujukan: ISO 2553; ISO 4063; AWS A2.4
- [ ] **Y6** (Rendah) Hal yang sengaja tidak dicakup: simbol bevel dan J (panah patah), sudut alur dan celah akar pada simbol, serta ISO sistem B. Putuskan apakah perlu ditambahkan.
  - Di mana: modul/simbol.html
  - Rujukan: Silabus 3.3 dan 3.4

## Desain sambungan las

- [ ] **SB1** (Tinggi) Angka contoh persiapan alur (sudut apit 60°, celah akar 2 mm, tinggi akar 2 mm, pelat 20 mm) adalah contoh tipikal untuk belajar, bukan tabel ISO 9692-1. Cocokkan dengan tabel standar atau WPS prodi, dan putuskan apakah angka resmi per proses dan tebal pelat perlu dimasukkan (perhatikan hak cipta standar).
  - Di mana: modul/sambungan.html, bagian 2 dan 3
  - Rujukan: ISO 9692-1 Tabel 1 sampai 4; WPS prodi
- [ ] **SB2** (Sedang) Sketsa enam tipe sambungan (tumpul, T, silang, sudut, tumpang, tepi) beserta keterangan kegunaan dan risikonya, terutama lamellar tearing pada T dan silang, fatigue buruk pada tumpang, dan tepi hanya untuk beban non-utama.
  - Di mana: modul/sambungan.html, bagian 1
  - Rujukan: ISO 17659; buku konstruksi las
- [ ] **SB3** (Tinggi) Klaim las penetrasi penuh sama kuat dengan pelat yang lebih lemah (EN 1993-1-8 pasal 4.7.1) dan perkiraan throat las sudut ganda yang menyamai pelat (0,57·t untuk S235, 0,59·t untuk S275, 0,74·t untuk S355, metode sederhana, beban searah las).
  - Di mana: modul/sambungan.html, bagian 4; js/sambungan.js
  - Rujukan: EN 1993-1-8 pasal 4.5 dan 4.7
- [ ] **SB4** (Sedang) Rumus luas alur V dan X (A = h·(b + h·tan(α/2)) + b·c, dan versi X), massa 7,85 × 10⁻⁶ kg/mm³, serta klaim penghematan X sekitar 41% pada contoh. Perhitungan tidak memuat kelebihan penguatan, percikan, atau efisiensi deposisi, jadi kebutuhan logam las nyata lebih besar.
  - Di mana: modul/sambungan.html, bagian 3; js/sambungan.js
  - Rujukan: Buku estimasi pengelasan
- [ ] **SB5** (Sedang) Batas bahwa alur I tanpa bevel hanya untuk pelat tipis (halaman memakai ambang 6 mm). Sumber pelatihan umum menyebut sekitar 3 mm untuk celah tertutup dan 6 mm untuk celah terbuka, belum dikonfirmasi dari standar.
  - Di mana: js/sambungan-ui.js; modul/sambungan.html
  - Rujukan: ISO 9692-1; WPS prodi
- [ ] **SB6** (Rendah) Delapan aturan merancang sambungan (jalur beban, logam las secukupnya, sudut alur dan akses, simetri, akses inspeksi, pertemuan las, transisi ketebalan landai, fatigue). Transisi ketebalan sengaja tidak diberi angka karena bergantung pada kode.
  - Di mana: modul/sambungan.html, bagian 5
  - Rujukan: Kode yang dipakai prodi

## Tegangan lentur, geser, von Mises

- [ ] **T1** (Sedang) Rumus σ = −M·y/I, τ = V·Q/(I·t), Q untuk persegi panjang dan profil I, dan τmaks = 1,5·V/A untuk persegi panjang.
  - Di mana: js/tegangan.js; modul/tegangan.html
  - Rujukan: Mekanika bahan
- [ ] **T2** (Sedang) Tiga rezim titik kritis von Mises pada profil I (sumbu netral untuk M kecil dan V besar, serat terluar untuk M besar dan V kecil, sambungan badan–sayap untuk keduanya besar) dan penerapannya pada balok beban titik.
  - Di mana: modul/tegangan.html
  - Rujukan: Mekanika bahan
- [ ] **T3** (Tinggi) Ukuran las badan–sayap: q = V·Qsayap/I dibagi dua las, dibandingkan dengan kapasitas las. Asumsi las menerus; beban terpusat pada sayap, las intermiten, dan fatigue perlu pemeriksaan tambahan.
  - Di mana: modul/tegangan.html, bagian 3
  - Rujukan: EN 1993-1-8; buku girder las
- [ ] **T4** (Rendah) Batas luluh S355 (355 MPa) dipasang tetap pada grafik, dan klaim Tresca paling jauh sekitar 15% lebih tinggi dari von Mises.
  - Di mana: modul/tegangan.html
  - Rujukan: Mekanika bahan

## Kekuatan las sudut

- [ ] **KL1** (Tinggi) Metode arah EN 1993-1-8 pasal 4.5.3.2 untuk las yang dibebani pada sudut φ terhadap sumbunya: τ∥ = F·cosφ/a dan σ⊥ = τ⊥ = F·sinφ/(√2·a) untuk gaya searah salah satu kaki (bidang throat 45°), syarat √(σ⊥² + 3(τ⊥² + τ∥²)) ≤ fu/(βw·γM2) dan σ⊥ ≤ fu/γM2, sehingga las melintang sekitar 22% lebih kuat daripada memanjang (√(3/2)). Periksa juga klaim bahwa kode lain (AISC 360) memberi faktor tambahan untuk las melintang dan bahwa las memanjang dan melintang pada satu sambungan tidak boleh dijumlahkan sembarangan.
  - Di mana: modul/kekuatan-las.html, bagian 1; js/kekuatan-las.js
  - Rujukan: EN 1993-1-8 pasal 4.5.3; AISC 360 pasal J2.4
- [ ] **KL2** (Sedang) Sambungan tumpang pelat tarik: aturan praktis bahwa tiap las memanjang tidak kurang dari jarak antar las (disebut dari AISC 360 J2.2b, belum dikonfirmasi ke teks standar), dan kuat pelat yang hanya memakai luluh penampang utuh (belum penampang bersih atau geser blok).
  - Di mana: modul/kekuatan-las.html, bagian 2
  - Rujukan: AISC 360 J2.2b; EN 1993-1-8; buku konstruksi baja
- [ ] **KL3** (Tinggi) Braket dengan beban eksentris: metode vektor elastis dengan las sebagai garis (J = l³/6 + l·d²/2, gaya torsi = M·r/J, geser langsung P/(2l), dijumlahkan sebagai vektor di sudut sisi beban), perbandingan dengan kapasitas per mm menurut metode sederhana, dan catatan bahwa metode ini konservatif karena mengabaikan redistribusi plastis.
  - Di mana: modul/kekuatan-las.html, bagian 3; js/kekuatan-las.js
  - Rujukan: Buku desain sambungan baja; EN 1993-1-8
- [ ] **KL4** (Rendah) Tabel jenis beban dan moda kegagalan (statis, siklik, impak atau suhu rendah, suhu tinggi, korosi) beserta pemeriksaan yang terkait.
  - Di mana: modul/kekuatan-las.html, bagian 4
  - Rujukan: Silabus 3.5

## Fatigue sambungan las

- [ ] **FT1** (Tinggi) Contoh kelas FAT: 112 (las tumpul digerinda rata, edisi IIW 2008), 90 (las tumpul apa adanya, simpangan sambungan ≤ 0,05·t), dan 80 (simpangan ≤ 0,15·t). Angka ini dari literatur sekunder tentang pedoman IIW, bukan dari tabel resmi. Edisi lebih baru dilaporkan memberi nilai berbeda (misalnya 125 untuk butt digerinda), dan kelas sambungan silang serta las sudut berbeban sengaja tidak dimuat karena tidak terkonfirmasi. Cocokkan dengan tabel kelas detail edisi yang dipakai prodi, dan putuskan apakah tabel resmi perlu dimasukkan (perhatikan hak cipta).
  - Di mana: js/fatigue.js (FAT_PRESETS); modul/fatigue.html
  - Rujukan: IIW, Recommendations for Fatigue Design of Welded Joints and Components (edisi yang berlaku)
- [ ] **FT2** (Tinggi) Bentuk kurva S-N: N = 2·10⁶·(FAT/Δσ)³ dengan m = 3 untuk tegangan normal, titik lutut 10⁷ siklus, dan garis putus-putus datar sesudahnya sebagai batas lelah amplitudo konstan. Perilaku di bawah titik lutut bergantung kode dan jenis beban (Eurocode 3 memakai titik lutut 5·10⁶ dan kemiringan berubah). Tegangan geser (m = 5), efek tebal pelat, dan amplitudo variabel di bawah batas lelah tidak dihitung.
  - Di mana: js/fatigue.js; modul/fatigue.html, bagian 2
  - Rujukan: IIW; EN 1993-1-9
- [ ] **FT3** (Sedang) Klaim bahwa pada las apa adanya tegangan sisa tarik mendekati luluh sehingga rentang Δσ yang menentukan umur, bukan σmaks atau rasio R. Klaim ini tidak berlaku untuk las yang sudah dilepas tegangan sisanya.
  - Di mana: modul/fatigue.html, bagian 1
  - Rujukan: IIW; buku fatigue sambungan las
- [ ] **FT4** (Sedang) Dasar statistik kelas FAT (probabilitas selamat dan tingkat keyakinan) sengaja tidak dibahas karena sumber yang terbaca tidak mengonfirmasinya; edisi dan kode berbeda memakai dasar berbeda. Putuskan apakah perlu ditambahkan.
  - Di mana: modul/fatigue.html
  - Rujukan: IIW; EN 1993-1-9
- [ ] **FT5** (Sedang) Aturan Miner dengan kriteria gagal D = 1 sebagai kriteria buku teks, dan rentang ekuivalen Δσeq = (Σ nᵢ·Δσᵢᵐ/Σ nᵢ)^(1/m). Kode desain biasanya memakai batas D lebih kecil atau faktor keamanan tambahan, yang tidak diberi angka di halaman.
  - Di mana: modul/fatigue.html, bagian 3; js/fatigue.js
  - Rujukan: IIW; EN 1993-1-9
- [ ] **FT6** (Sedang) Klaim perbaikan umur: penggerindaan ujung las, TIG dressing, dan peening (palu, jarum, HFMI). Satu sumber sekunder melaporkan HFMI menaikkan kelas hingga sekitar 8 tingkat (umur sekitar 16 kali) pada detail yang diuji; itu bukan angka umum. Kelas FAT disusun dalam deret geometri dengan rasio 10^(1/20) ≈ 1,122.
  - Di mana: modul/fatigue.html, bagian 4; js/fatigue.js
  - Rujukan: IIW, pedoman HFMI dan pedoman perlakuan pasca las
- [ ] **FT7** (Sedang) Klaim bahwa analisis fatigue di SolidWorks umumnya memakai kurva S-N bahan (spesimen mulus) sehingga umurnya tidak mewakili sambungan las, dan bahwa tegangan puncak di ujung las yang tajam tidak boleh dimasukkan ke kurva kelas FAT (hot-spot atau takik efektif memakai prosedur dan kurva sendiri).
  - Di mana: modul/fatigue.html, bagian 5
  - Rujukan: Dokumentasi SolidWorks Simulation; IIW

## Lembar tugas P1

- [ ] **TP1** (Tinggi) Langkah set-up SolidWorks: satuan MMGS, material E = 210.000 MPa, tumpuan sendi dan rol (satu ujung ditahan vertikal dan horizontal, ujung lain hanya vertikal), beban titik pada permukaan kecil, serta membaca tegangan di serat bawah tengah bentang.
  - Di mana: modul/tugas-p1.html, bagian 3
  - Rujukan: Uji langsung di SolidWorks lab
- [ ] **TP2** (Sedang) Toleransi pemeriksa (reaksi 1%, tegangan 10%, lendutan 5%) dan batas bentang L ≥ 12 × tinggi agar FEM solid mendekati teori balok. Cocokkan dengan hasil FEM yang sebenarnya.
  - Di mana: js/tugas.js
  - Rujukan: Percobaan di lab
- [ ] **TP3** (Sedang) Rentang soal yang dibangkitkan dari NIM (tegangan 20 sampai 160 MPa, lendutan ≥ 0,5 mm) wajar untuk dikerjakan di lab.
  - Di mana: js/tugas.js
  - Rujukan: Pengalaman dosen

## Templat laporan P1

- [ ] **LP1** (Sedang) Struktur laporan (enam bagian), empat pertanyaan analisis ditambah kesimpulan, kriteria konvergensi mesh (perubahan ≤ 2% antara dua mesh terhalus), dan batas minimum kata.
  - Di mana: modul/laporan-p1.html; js/laporan.js
  - Rujukan: Format laporan praktikum jurusan
- [ ] **LP2** (Rendah) Lampiran gambar tidak tersimpan otomatis dan isian hanya tersimpan di satu perangkat. Putuskan apakah mahasiswa perlu mencetak ke PDF di akhir sesi.
  - Di mana: modul/laporan-p1.html
  - Rujukan: Prosedur lab

## Templat laporan P2

- [ ] **LQ1** (Sedang) Enam bagian laporan P2, empat pertanyaan analisis ditambah kesimpulan, kriteria konvergensi (perubahan ≤ 3% antara dua mesh terhalus untuk tegangan, selisih ≤ 8% terhadap kunci di tepi lubang), dan pertanyaan tentang Kt penampang bersih dan penampang utuh. Cocokkan dengan format laporan jurusan.
  - Di mana: modul/laporan-p2.html; js/laporan-p2.js
  - Rujukan: Format laporan praktikum jurusan

## Lembar tugas P2

- [ ] **TQ1** (Tinggi) Rumus Kt Peterson untuk pelat berlubang: Kt = 3,00 − 3,14r + 3,667r² − 1,527r³ (penampang bersih, r = d/W). Dinyatakan akurat kira-kira 1 sampai 2% untuk d/W antara 0,2 dan 0,5. Nilai ini jadi kunci jawaban.
  - Di mana: js/tugas2.js; modul/tugas-p2.html
  - Rujukan: Peterson, Stress Concentration Factors; buku mekanika bahan
- [ ] **TQ2** (Tinggi) Set-up SolidWorks kasus A: Fixed Geometry di satu ujung, Mesh Control pada muka lubang dengan ukuran d/2 sampai d/16, dan apakah tegangan maksimum global benar-benar di tepi lubang (bukan di dekat penjepit). Jika tidak, apakah petunjuk Probe cukup.
  - Di mana: modul/tugas-p2.html, bagian 4
  - Rujukan: Uji langsung di SolidWorks lab
- [ ] **TQ3** (Tinggi) Kasus B: apakah beban pada satu titik atau garis kecil menghasilkan singularitas von Mises yang jelas di versi SolidWorks lab, dan bagaimana mahasiswa menerapkannya (misalnya garis belah pada permukaan).
  - Di mana: modul/tugas-p2.html, bagian 4
  - Rujukan: Uji langsung di SolidWorks lab
- [ ] **TQ4** (Sedang) Klaim bahwa elemen kualitas High (orde dua) umumnya konvergen lebih cepat daripada Draft (orde satu).
  - Di mana: modul/tugas-p2.html, catatan di bagian 4
  - Rujukan: Dokumentasi SolidWorks Simulation
- [ ] **TQ5** (Sedang) Toleransi pemeriksa (tegangan tepi lubang 8%, tegangan bawah 10%, lendutan 5%) serta jumlah elemen dan waktu komputasi pada ukuran d/16 di PC lab.
  - Di mana: js/tugas2.js
  - Rujukan: Percobaan di lab

## Lembar tugas P4

- [ ] **TR1** (Tinggi) Set-up SolidWorks P4: las sebagai badan terpisah dengan kontak Bonded, tumpuan dan beban tarik (kasus A), pemasangan beban eksentris pada braket (kasus B), Mesh Control di sekitar las, serta cara membaca von Mises di tengah panjang las pada bidang throat dan tegangan normal pelat jauh dari las. Panduan ini belum diuji di SolidWorks; pemodelan las mengikuti yang diajarkan di P3.
  - Di mana: modul/tugas-p4.html, bagian 4
  - Rujukan: Uji langsung di SolidWorks lab; materi P3
- [ ] **TR2** (Tinggi) Klaim bahwa von Mises di ujung atau kaki las yang bersudut tajam naik terus saat mesh dihaluskan (singularitas), sedangkan di tengah las stabil. Periksa apakah ini terjadi pada model yang dibuat mahasiswa, dan apakah rentang wajar tengah las 0,4 sampai 1,3 kali tegangan nominal (perkiraan, bukan batas standar) sesuai dengan hasil sebenarnya.
  - Di mana: modul/tugas-p4.html; js/tugas4.js (bandCheck, assessMid, assessEnd)
  - Rujukan: Percobaan di lab; literatur FEM sambungan las
- [ ] **TR3** (Sedang) Kasus B: prediksi bahwa las sisi dekat beban lebih terbebani (rasio gaya las dekat/jauh dari hitungan tangan), dan apakah rasio von Mises maksimum dari FEM mengikuti arah yang sama. Reaksi tumpuan harus sama dengan P.
  - Di mana: modul/tugas-p4.html, bagian 5
  - Rujukan: Percobaan di lab
- [ ] **TR4** (Sedang) Rentang soal yang dibangkitkan dari NIM: hanya S355, pemanfaatan las 45 sampai 80% (kasus A) dan 45 sampai 90% (kasus B), panjang tiap las ≥ lebar pelat, dan ukuran elemen z sampai z/8. Cek jumlah elemen dan waktu komputasi di PC lab.
  - Di mana: js/tugas4.js
  - Rujukan: Pengalaman dosen
- [ ] **TR5** (Rendah) Toleransi pemeriksa untuk kunci eksak: hitungan tangan 1 sampai 3%, jumlah reaksi tumpuan 1%, dan tegangan pelat jauh dari las 5%.
  - Di mana: js/tugas4.js
  - Rujukan: Percobaan di lab

## Templat laporan P4

- [ ] **LR1** (Sedang) Struktur laporan P4 (enam bagian), pilihan pemodelan ujung atau kaki las yang wajib dilaporkan (tajam, dibulatkan, atau konektor las), enam pertanyaan analisis termasuk pilihan pemodelan, minimum kata, dan fitur otomatis yang menyalin angka dari lembar tugas P4 saat laporan pertama kali dibuka. Putuskan apakah penyalinan otomatis itu sesuai dengan kebijakan laporan jurusan.
  - Di mana: modul/laporan-p4.html; js/laporan-p4.js
  - Rujukan: Format laporan praktikum jurusan

## Dokumen materi referensi publik

- [ ] **MR1** (Sedang) Rumus dan nilai contoh: tebal bejana (ASME UG-27, EN 13445), kelas FAT contoh (112 dan 90), dan klaim bahwa analisis fatigue SolidWorks umumnya memakai kurva S-N material sehingga tidak mewakili fatigue las (kelas FAT IIW).
  - Di mana: materi-iwe-kekuatan-struktur-referensi-publik.md; rencana-perkuliahan.md
  - Rujukan: IIW fatigue recommendations; EN 13445-3; ASME VIII; dokumentasi SolidWorks
- [ ] **MR2** (Sedang) Daftar standar rujukan (ISO 9692, 2553, 5817; EN 1993-1-8 dan 1-9; EN 1999-1-1; BS 7910; EN 13445; ASME VIII) dan ketersediaannya di prodi.
  - Di mana: materi-iwe-kekuatan-struktur-referensi-publik.md
  - Rujukan: Perpustakaan prodi
- [ ] **MR3** (Rendah) Jam per subjek pada outline Modul 3 sesuai dengan IAB-252r6-26 Part 1 yang berlaku saat ini.
  - Di mana: outline-iwe-kekuatan-struktur.md
  - Rujukan: IAB-252r6-26 Part 1

## Modul fraktur

- [ ] **FR1** (Tinggi) Rumus K = Y·σ·√(πa) dengan Y = 1 (retak tengah pelat lebar) dan 1,12 (retak tepi), ukuran cacat kritis a_c = (1/π)(Kmat/(Yσ))², dan konversi satuan MPa√m ke N/mm^1,5 (×31,62).
  - Di mana: js/fraktur.js; modul/fraktur.html
  - Rujukan: BS 7910; Anderson, Fracture Mechanics
- [ ] **FR2** (Tinggi) Hukum Paris dengan C = 5,21×10⁻¹³ dan m = 3 (da/dN dalam mm/siklus, ΔK dalam N/mm^1,5) sebagai nilai baja ferit-perlit, dan bentuk tertutup jumlah siklus.
  - Di mana: js/fraktur.js (PARIS_STEEL)
  - Rujukan: BS 7910 tabel laju rambat retak; IIW
- [ ] **FR3** (Tinggi) Kurva FAD opsi 1: f(Lr) = [1 + 0,5·Lr²]⁻¹ᐟ² · [0,3 + 0,7·exp(−μ·Lr⁶)], μ = min(0,001·E/σy; 0,6), batas Lr = (σy+σu)/(2σy), dan arti Kr serta Lr.
  - Di mana: js/fraktur.js (fadCurve, assessFlaw)
  - Rujukan: BS 7910; R6 opsi 1
- [ ] **FR4** (Sedang) Persyaratan Charpy kualitas baja EN 10025-2 (JR 27 J pada +20 °C, J0 27 J pada 0 °C, J2 27 J pada −20 °C, K2 40 J pada −20 °C) dan kurva Charpy model tanh (Eu 200 J, El 5 J, lebar 25 °C) yang hanya ilustrasi.
  - Di mana: js/fraktur.js (CHARPY_GRADES, charpyEnergy)
  - Rujukan: EN 10025-2

## Modul bejana tekan

- [ ] **BJ1** (Tinggi) Rumus tebal ASME VIII Div. 1: silinder keliling t = PR/(SE − 0,6P), memanjang t = PR/(2SE + 0,4P), elips 2:1 t = PD/(2SE − 0,2P), setengah bola t = PR/(2SE − 0,2P), batas P ≤ 0,385·S·E dan t ≤ R/2, serta tekanan kerja maksimum.
  - Di mana: js/bejana.js
  - Rujukan: ASME VIII Div. 1 UG-27, UG-32
- [ ] **BJ2** (Tinggi) Efisiensi sambungan tumpul E = 1,0 / 0,85 / 0,70 untuk radiografi penuh / sebagian / tanpa, dan nilai S = 138 MPa sebagai contoh SA-516 Gr.70, apakah wajar dipakai sebagai contoh pengajaran.
  - Di mana: js/bejana.js (E_JOINT); modul/bejana.html
  - Rujukan: ASME VIII UW-12; ASME II-D
- [ ] **BJ3** (Sedang) Rumus EN 13445-3 e = p·Di/(2·f·z − p), pemakaian f = S dan z = E untuk perbandingan, serta perlakuan korosi (R + c lalu tebal nominal + c) dan daftar tebal pelat contoh.
  - Di mana: js/bejana.js; modul/bejana.html
  - Rujukan: EN 13445-3

## Lembar tugas P5

- [ ] **TS1** (Tinggi) Kurva S-N bahan model Basquin dua titik (S1000 = 0,9·Su pada 10³ siklus, S1e6 antara 0,38 dan 0,46·Su pada 10⁶, eksponen 1/|b| sekitar 9) sebagai pendekatan pengajaran, dan klaim R = −1 tanpa koreksi tegangan rata-rata. Cocokkan dengan cara SolidWorks versi lab menerima kurva S-N dan opsi event beban fully reversed.
  - Di mana: js/tugas5.js; modul/tugas-p5.html bagian 3 dan 4
  - Rujukan: Dokumentasi SolidWorks Simulation fatigue; buku fatigue (Basquin)
- [ ] **TS2** (Tinggi) Perbandingan dengan las tumpul apa adanya memakai FAT 90 pada Δσ = 2·σgross (contoh, tidak terkonfirmasi), dan pernyataan bahwa rasio umur pelat berlubang lawan las memberi pelajaran tentang tegangan sisa dan ujung las. Putuskan apakah angka FAT perlu diganti dengan kelas dari tabel prodi.
  - Di mana: js/tugas5.js (FAT_WELD); modul/tugas-p5.html bagian 5
  - Rujukan: IIW; EN 1993-1-9
- [ ] **TS3** (Sedang) Pita faktor 3 pada umur sebagai ukuran sesuai (umur ∝ tegangan^9), pemeriksa hitungan tangan 15%, dan rentang soal NIM (umur 5·10⁴ sampai 2·10⁶ siklus, rasio umur lubang/las 0,1 sampai 10). Cek apakah hasil fatigue SolidWorks di lab cukup dekat dengan kunci.
  - Di mana: js/tugas5.js
  - Rujukan: Percobaan di lab

## Lembar tugas P6

- [ ] **TT1** (Tinggi) Kelas FAT 112, 90, dan 80 untuk las tumpul sebagai contoh soal (sama dengan modul fatigue), pernyataan bahwa Δσ dihitung penuh pada las apa adanya berapa pun R, dan keuntungan perbaikan k kelas (umur × 10^(3k/20); k = 2 atau 4 dipakai sebagai contoh). Cocokkan dengan tabel kelas detail dan pedoman perbaikan yang dipakai prodi.
  - Di mana: js/tugas6.js; modul/tugas-p6.html
  - Rujukan: IIW; EN 1993-1-9
- [ ] **TT2** (Sedang) Kriteria gagal Miner D = 1 pada umur tahun = 1/D, rentang soal NIM (umur 6 sampai 40 tahun, tiga blok Δσ 40 sampai 130 MPa), tanpa batas lelah di bawah titik lutut. Apakah cara ini cukup untuk latihan, atau perlu batas D lebih kecil menurut kode.
  - Di mana: js/tugas6.js
  - Rujukan: IIW; EN 1993-1-9
- [ ] **TT3** (Sedang) Langkah FEM: tegangan nominal jauh dari las dan reaksi tumpuan sebagai pemeriksa model (toleransi 5% dan 1%), serta klaim bahwa von Mises di kaki las tajam naik terus saat mesh dihaluskan dan tidak boleh masuk kurva FAT. Belum diuji di SolidWorks lab.
  - Di mana: modul/tugas-p6.html bagian 4 dan 5; js/tugas-p6.js
  - Rujukan: Uji langsung di SolidWorks lab

## Templat laporan P5

- [ ] **LS1** (Sedang) Struktur laporan P5 (enam bagian), lima pertanyaan analisis ditambah kesimpulan, minimum kata, dan fitur penyalinan otomatis angka dari lembar tugas P5. Cocokkan dengan format laporan jurusan.
  - Di mana: modul/laporan-p5.html; js/laporan-p5.js
  - Rujukan: Format laporan praktikum jurusan

## Modul tegangan sisa

- [ ] **TX1** (Tinggi) Klaim bahwa tegangan sisa memanjang di las apa adanya pada baja karbon mendekati luluh (tarik), diimbangi tekan di sekitarnya (σt·b = σc·(W − b)), ΔT luluh = σy/(E·α) dengan α = 12·10⁻⁶ /K, dan pernyataan bahwa tegangan sisa menggeser siklus ke atas tanpa mengubah Δσ. Periksa juga tabel jenis distorsi dan pengendaliannya.
  - Di mana: js/tegangan-sisa.js; modul/tegangan-sisa.html
  - Rujukan: IIW; buku distorsi dan tegangan sisa las; BS 7910 (tegangan sekunder)
- [ ] **TX2** (Tinggi) Efisiensi termal per proses untuk masukan panas Q = k·U·I/(v·1000): MMA 0,8, SAW 1,0, MAG 0,8, TIG 0,6 (diambil dari ingatan atas EN 1011-1) dan satuan kJ/mm dengan v dalam mm/s.
  - Di mana: js/tegangan-sisa.js (PROCESS_K)
  - Rujukan: EN 1011-1
- [ ] **TX3** (Sedang) Pernyataan tentang efek PWHT dan peening dan bahwa persentase pengurangan hanya masukan ilustrasi; apakah perlu dikaitkan dengan angka kode atau WPS.
  - Di mana: modul/tegangan-sisa.html bagian 4
  - Rujukan: Kode dan WPS prodi

## Lembar tugas P7

- [ ] **TY1** (Tinggi) Rancangan proyek terpadu bejana tekan: tegangan membran pada jari-jari rata-rata kondisi berkorosi untuk fatigue dan fraktur, kelas FAT 90 untuk las memanjang apa adanya (Δσ = σ pada siklus 0 → P), Y = 1,12, σy = 355 MPa, dan penambahan tegangan sisa setinggi luluh pada σ untuk K (pendekatan konservatif sederhana, bukan prosedur BS 7910). Putuskan apakah penyederhanaan ini layak untuk latihan.
  - Di mana: js/tugas7.js; modul/tugas-p7.html
  - Rujukan: BS 7910; ASME VIII; IIW
- [ ] **TY2** (Sedang) Rentang soal NIM (P 1 sampai 2,5 MPa, Di 800 sampai 1500 mm, E 1,0 / 0,85 / 0,70, cacat 2 sampai 5 mm, Kmat 60 sampai 120 MPa√m, umur 5 sampai 80 tahun), dan apakah perlu laporan akhir P7 terpisah.
  - Di mana: js/tugas7.js
  - Rujukan: Pengalaman dosen

## Templat laporan P6

- [ ] **LT1** (Sedang) Struktur laporan P6 (enam bagian), lima pertanyaan analisis ditambah kesimpulan, kolom pernyataan, dan penyalinan otomatis angka dari lembar tugas P6. Cocokkan dengan format laporan jurusan.
  - Di mana: modul/laporan-p6.html; js/laporan-p6.js
  - Rujukan: Format laporan praktikum jurusan

## Rangkuman UTS dan UAS

- [ ] **RK1** (Sedang) Lembar rumus per pekan dan enam soal hitung per ujian (jenis soal, toleransi pembulatan, pembahasan) sudah mewakili materi yang diujikan. Soal dibangkitkan di browser dan bukan pengaman ujian bernilai.
  - Di mana: js/rangkuman.js; modul/rangkuman.html; js/rangkuman-ui.js
  - Rujukan: Kisi-kisi UTS dan UAS dosen

## Templat laporan akhir P7

- [ ] **LA1** (Sedang) Struktur laporan akhir P7 (ringkasan eksekutif, hitungan, keputusan dan alternatif E, evaluasi risiko, rekomendasi dan batasan, lampiran), minimum kata tiap bagian (30 sampai 50 kata), dan penyalinan otomatis angka serta keputusan dari lembar tugas P7. Cocokkan dengan format laporan akhir jurusan dan apakah perlu bagian tambahan seperti daftar pustaka.
  - Di mana: modul/laporan-p7.html; js/laporan-p7.js
  - Rujukan: Format laporan akhir jurusan
