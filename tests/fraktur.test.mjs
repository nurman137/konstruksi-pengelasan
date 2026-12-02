// Jalankan: node tests/fraktur.test.mjs
import assert from 'node:assert/strict';
import { stressIntensity, criticalFlaw, charpyEnergy, t0FromRequirement, CHARPY_GRADES, CHARPY_SHELF, parisCycles, parisCurve, fadCurve, lrMax, assessFlaw, K_TO_NMM } from '../js/fraktur.js';

// Pembanding relatif murni
const near = (a, b, tol = 1e-6) => assert.ok(Math.abs(a - b) <= tol * Math.abs(b), `${a} != ${b} (toleransi relatif ${tol})`);

// K = Yσ√(πa): σ = 200 MPa, a = 5 mm, Y = 1 → 25,07 MPa√m (hitungan tangan)
near(stressIntensity(200, 5), 200 * Math.sqrt(Math.PI * 0.005), 1e-12);
near(stressIntensity(200, 5), 25.066, 1e-4);
// K naik dengan √a dan sebanding dengan σ dan Y
near(stressIntensity(200, 20) / stressIntensity(200, 5), 2, 1e-12);
near(stressIntensity(400, 5) / stressIntensity(200, 5), 2, 1e-12);
near(stressIntensity(200, 5, 1.12) / stressIntensity(200, 5), 1.12, 1e-12);
// Retak kritis: K(a_c) = Kmat; contoh σ = 200, Kmat = 50 → 19,89 mm; Kmat dua kali → a_c empat kali
for (const [s, K, Y] of [[200, 50, 1], [150, 80, 1.12], [300, 35, 1], [100, 120, 1.12]]) {
  near(stressIntensity(s, criticalFlaw(s, K, Y), Y), K, 1e-12);
}
near(criticalFlaw(200, 50), 19.894, 1e-4);
near(criticalFlaw(200, 100) / criticalFlaw(200, 50), 4, 1e-12);
near(criticalFlaw(400, 50) / criticalFlaw(200, 50), 1 / 4, 1e-12);
near(K_TO_NMM, 31.6228, 1e-5);

// Charpy: kurva melewati energi persyaratan tepat pada suhu uji; titik tengah = rata-rata dataran
for (const [id, g] of Object.entries(CHARPY_GRADES)) {
  const T0 = t0FromRequirement(g.E, g.T);
  near(charpyEnergy(g.T, T0), g.E, 1e-9);
  assert.ok(T0 > g.T, `${id}: titik tengah transisi harus di atas suhu uji karena E < energi tengah`);
}
{
  const { Eu, El } = CHARPY_SHELF;
  near(charpyEnergy(0, 0), (Eu + El) / 2, 1e-12);
  // monotonik naik terhadap suhu dan berbatas di dataran bawah dan atas
  let prev = -Infinity;
  for (let T = -150; T <= 150; T += 5) { const e = charpyEnergy(T, 0); assert.ok(e > prev); prev = e; assert.ok(e > El && e < Eu); }
  assert.ok(charpyEnergy(-500, 0) < El + 1e-6 && charpyEnergy(500, 0) > Eu - 1e-6);
  // kualitas yang diuji pada suhu lebih rendah punya titik tengah transisi lebih rendah (lebih tangguh pada suhu rendah)
  const tJR = t0FromRequirement(27, 20); const tJ0 = t0FromRequirement(27, 0); const tJ2 = t0FromRequirement(27, -20);
  assert.ok(tJR > tJ0 && tJ0 > tJ2);
  // K2 (40 J) pada suhu uji yang sama dengan J2 lebih tangguh: titik tengahnya lebih rendah
  assert.ok(t0FromRequirement(40, -20) < tJ2);
  // pada suhu di bawah suhu uji energi turun di bawah persyaratan, dan naik di atasnya
  const T0j2 = t0FromRequirement(27, -20);
  assert.ok(charpyEnergy(-40, T0j2) < 27 && charpyEnergy(0, T0j2) > 27);
}

// Paris: bentuk tertutup sama dengan integrasi numerik; skala dengan Δσ^−3
{
  const p = { a0: 1, af: 20, dSigma: 100, Y: 1 };
  const closed = parisCycles(p);
  const num = parisCurve(p, 4000);
  near(num[num.length - 1].N, closed, 1e-4);
  near(parisCycles({ ...p, dSigma: 200 }) / closed, 1 / 8, 1e-12);
  // retak awal lebih besar → siklus lebih sedikit, dan sebagian besar umur dihabiskan saat retak masih kecil
  assert.ok(parisCycles({ ...p, a0: 2 }) < closed);
  const half = parisCycles({ ...p, a0: 1, af: 4 });
  assert.ok(half / closed > 0.5, 'lebih dari separuh umur terpakai saat retak tumbuh dari 1 ke 4 mm (dari 1 ke 20 mm)');
  // hitungan tangan m = 3: N = 2/(C·(YΔσ√π)³)·(a0^(−1/2) − af^(−1/2))
  const C = 5.21e-13;
  near(closed, (2 / (C * (100 * Math.sqrt(Math.PI)) ** 3)) * (1 / Math.sqrt(1) - 1 / Math.sqrt(20)), 1e-12);
  assert.equal(parisCycles({ a0: 5, af: 5, dSigma: 100 }), 0);
  // m = 4 juga konsisten dengan integrasi numerik
  const p4 = { a0: 1, af: 10, dSigma: 80, Y: 1.12, C: 1e-14, m: 4 };
  near(parisCurve(p4, 4000).at(-1).N, parisCycles(p4), 1e-4);
}

// FAD opsi 1: f(0) = 1, f(1) ≈ 0,5586, turun monoton, positif; Lr maks
{
  near(fadCurve(0, 210000, 355), 1, 1e-12);
  // S355: E/σy = 591,5 → μ = 0,5915 (di bawah batas 0,6), jadi f(1) = 0,5613
  const mu355 = 0.001 * 210000 / 355;
  assert.ok(mu355 < 0.6);
  near(fadCurve(1, 210000, 355), (1 / Math.sqrt(1.5)) * (0.3 + 0.7 * Math.exp(-mu355)), 1e-12);
  near(fadCurve(1, 210000, 355), 0.5613, 1e-3);
  // baja luluh rendah (σy = 235): E/σy = 893 → μ dibatasi 0,6, jadi f(1) = 0,5586
  near(fadCurve(1, 210000, 235), (1 / Math.sqrt(1.5)) * (0.3 + 0.7 * Math.exp(-0.6)), 1e-12);
  near(fadCurve(1, 210000, 235), 0.5586, 1e-3);
  let prev = 2;
  for (let L = 0; L <= 1.2; L += 0.05) { const f = fadCurve(L, 210000, 355); assert.ok(f < prev && f > 0); prev = f; }
  near(lrMax(355, 510), (355 + 510) / (2 * 355), 1e-12);
  near(lrMax(355, 510), 1.2183, 1e-3);
  // μ dibatasi 0,6: baja luluh rendah (E/σy besar) dan tinggi sama-sama aman
  assert.ok(Number.isFinite(fadCurve(1, 210000, 1000)));
}
// Penilaian cacat: kecil → aman; membesar → melewati kurva; beban plastis berlebih → di luar Lr maks
{
  const base = { sigma: 150, Kmat: 100, sigY: 355, sigU: 510, Y: 1 };
  const small = assessFlaw({ ...base, a: 2 });
  const big = assessFlaw({ ...base, a: 200 }); // pada a ≈ 125 mm Kr melewati kurva f(Lr) ≈ 0,956; 120 mm masih aman
  assert.equal(small.safe, true); assert.equal(big.safe, false);
  near(small.K, stressIntensity(150, 2), 1e-12); near(small.Kr, small.K / 100, 1e-12);
  near(small.Lr, 150 / 355, 1e-12);
  assert.ok(small.margin > 1 && big.margin < 1);
  // ketangguhan rendah membuat cacat yang sama tidak aman
  assert.equal(assessFlaw({ ...base, a: 20, Kmat: 100 }).safe, true);
  assert.equal(assessFlaw({ ...base, a: 20, Kmat: 30 }).safe, false);
  // tegangan di atas Lr maks → runtuh plastis, tidak aman berapa pun K-nya
  assert.equal(assessFlaw({ sigma: 480, a: 0.1, Kmat: 500, sigY: 355, sigU: 510 }).safe, false);
  // titik tepat pada kurva: batas antara aman dan tidak aman dilintasi saat a naik
  let lastSafe = true; let flips = 0;
  for (let a = 1; a <= 200; a += 1) { const s = assessFlaw({ ...base, a }).safe; if (s !== lastSafe) flips++; lastSafe = s; }
  assert.equal(flips, 1, 'status harus berubah tepat sekali');
}
console.log('uji fraktur lolos');
