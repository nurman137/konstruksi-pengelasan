// Jalankan: node tests/fatigue.test.mjs
import assert from 'node:assert/strict';
import { stressParams, cyclesToFailure, allowableRange, fatigueLimit, miner, equivalentRange, classStrengthGain, classLifeGain, lifeRatio, yearsFromCycles, CLASS_RATIO, FAT_PRESETS, N_REF } from '../js/fatigue.js';

// Pembanding relatif murni
const near = (a, b, tol = 1e-6) => assert.ok(Math.abs(a - b) <= tol * Math.abs(b), `${a} != ${b} (toleransi relatif ${tol})`);

// Parameter siklus
{
  const p = stressParams(100, 20);
  near(p.range, 80); near(p.mean, 60); near(p.amp, 40); near(p.R, 0.2);
  near(stressParams(100, -100).R, -1);
  near(stressParams(100, 0).R + 1, 1); // R = 0 (tarik berdenyut)
}
// Definisi FAT: pada Δσ = FAT jumlah siklus tepat 2·10⁶
for (const fat of [80, 90, 112]) near(cyclesToFailure(fat, fat), N_REF, 1e-12);
// Hitungan tangan: FAT 90, Δσ = 100 MPa → N = 2e6·(0,9)³ = 1.458.000
near(cyclesToFailure(90, 100), 1.458e6, 1e-12);
// Rentang tegangan dua kali lebih besar → umur 1/8 (m = 3)
near(cyclesToFailure(90, 200) / cyclesToFailure(90, 100), 1 / 8, 1e-12);
// Invers: allowableRange dan cyclesToFailure saling membalik
for (const fat of [80, 90, 112]) for (const N of [1e5, 1e6, 5e6]) near(cyclesToFailure(fat, allowableRange(fat, N)), N, 1e-9);
// Batas lelah pada titik lutut 10⁷: FAT·(0,2)^(1/3)
near(fatigueLimit(90), 90 * 0.2 ** (1 / 3), 1e-12);
near(fatigueLimit(90), 52.6, 2e-3);
// Δσ nol atau negatif → tidak ada kerusakan
assert.equal(cyclesToFailure(90, 0), Infinity);

// Miner: dua jalan ke jawaban yang sama (jumlah nᵢ/Nᵢ lawan rentang ekuivalen)
{
  const blocks = [{ range: 150, n: 2e4 }, { range: 100, n: 2e5 }, { range: 60, n: 2e6 }];
  const m = miner(blocks, 90);
  const manual = 2e4 / (2e6 * (90 / 150) ** 3) + 2e5 / (2e6 * (90 / 100) ** 3) + 2e6 / (2e6 * (90 / 60) ** 3);
  near(m.D, manual, 1e-12);
  const eq = equivalentRange(blocks);
  const ntot = blocks.reduce((s, b) => s + b.n, 0);
  // D juga sama dengan ntot / N(Δσeq)
  near(m.D, ntot / cyclesToFailure(90, eq), 1e-9);
  near(m.repeats, 1 / m.D, 1e-12);
  // blok tunggal: D = n / N
  near(miner([{ range: 100, n: 7.29e5 }], 90).D, 0.5, 1e-9);
  // rentang ekuivalen berada di antara rentang terkecil dan terbesar
  assert.ok(eq > 60 && eq < 150);
  // satu blok → rentang ekuivalen sama dengan rentangnya
  near(equivalentRange([{ range: 80, n: 1e6 }]), 80, 1e-12);
  // blok dengan rentang sangat kecil hampir tidak menambah kerusakan
  assert.ok(miner([{ range: 5, n: 1e9 }], 90).D < 0.1);
}
// Kelas FAT: deret geometri rasio 10^(1/20); lompatan kelas dan umur
{
  near(CLASS_RATIO, 1.1220, 1e-3);
  // deret tabel yang dikenal: 80 → 90 → 100 → 112 kira-kira satu rasio tiap langkah
  near(90 / 80, CLASS_RATIO, 0.015); near(100 / 90, CLASS_RATIO, 0.015); near(112 / 100, CLASS_RATIO, 0.002);
  near(classStrengthGain(1), CLASS_RATIO, 1e-12);
  near(classLifeGain(1), CLASS_RATIO ** 3, 1e-12); near(classLifeGain(1), 1.413, 1e-3);
  near(classLifeGain(8), 15.85, 1e-3); // delapan kelas ≈ 16 kali umur
  near(classLifeGain(0), 1, 1e-12);
}
// Perbandingan detail: FAT 90 lawan 80 pada tegangan sama; 112 lawan 90
near(lifeRatio(90, 80), 1.4238, 1e-3);
near(lifeRatio(112, 90), 1.927, 1e-3);
near(cyclesToFailure(90, 100) / cyclesToFailure(80, 100), lifeRatio(90, 80), 1e-12);
// Contoh kelas: hanya tiga, urut menurun, dan dari sumber terkonfirmasi
assert.deepEqual(FAT_PRESETS.map((p) => p.fat), [112, 90, 80]);
// Tahun: 1,46 juta siklus pada 1000 siklus/hari ≈ 4,0 tahun
near(yearsFromCycles(1.46e6, 1000), 4.0, 1e-2);
console.log('uji fatigue lolos');
