// Jalankan: node tests/tegangan.test.mjs
import assert from 'node:assert/strict';
import { props, widthAt, firstMoment, bendingAt, shearAt, vonMises, vonMisesPlane, principal, tresca, profile, webFlangeShearFlow, weldDesignStrength, requiredThroat } from '../js/tegangan.js';
import { filletCapacity } from '../js/calc.js';

// Pembanding relatif murni
const near = (a, b, tol = 1e-6) => assert.ok(Math.abs(a - b) <= tol * Math.abs(b), `${a} != ${b} (toleransi relatif ${tol})`);

const RECT = { b: 50, h: 100 };
const ISEC = { bf: 100, tf: 10, h: 200, tw: 8 };

/** Integral numerik ∫ f(y)·lebar(y) dy di seluruh tinggi (titik tengah, banyak langkah). */
function integrate(shape, d, f, n = 20000) {
  const dy = d.h / n;
  let s = 0;
  for (let i = 0; i < n; i++) {
    const y = -d.h / 2 + (i + 0.5) * dy;
    s += f(y) * widthAt(shape, d, y) * dy;
  }
  return s;
}

for (const [shape, d] of [['rect', RECT], ['isec', ISEC]]) {
  const p = props(shape, d);
  // Luas dari lebar(y)
  near(integrate(shape, d, () => 1), p.A, 1e-6);
  // Momen inersia dari ∫ y² dA
  near(integrate(shape, d, (y) => y * y), p.I, 1e-5);
  // Kesetimbangan lentur: ∫σ dA = 0 dan −∫σ·y dA = M
  const M = 12e6; // N·mm
  const Fnet = integrate(shape, d, (y) => bendingAt(shape, d, M, y));
  assert.ok(Math.abs(Fnet) < 1e-6 * M, `gaya normal netto bukan nol: ${Fnet}`);
  near(-integrate(shape, d, (y) => bendingAt(shape, d, M, y) * y), M, 1e-5);
  // Kesetimbangan geser: ∫τ dA = V (resultan tegangan geser sama dengan gaya geser)
  const V = 80e3; // N
  near(integrate(shape, d, (y) => shearAt(shape, d, V, y)), V, 1e-4);
  // Tegangan geser nol di serat terluar
  assert.ok(Math.abs(shearAt(shape, d, V, d.h / 2)) < 1e-6);
  // Lentur maksimum di serat terluar sama dengan M/W
  near(Math.abs(bendingAt(shape, d, M, d.h / 2)), M / p.W, 1e-9);
  // Tanda: serat bawah tarik, serat atas tekan untuk M positif
  assert.ok(bendingAt(shape, d, M, -d.h / 2) > 0 && bendingAt(shape, d, M, d.h / 2) < 0);
}

// Persegi panjang: τmaks = 1,5·V/A di sumbu netral, parabola
{
  const V = 50e3;
  near(shearAt('rect', RECT, V, 0), 1.5 * V / (RECT.b * RECT.h), 1e-9);
  near(shearAt('rect', RECT, V, 25), 1.5 * (V / 5000) * (1 - (25 / 50) ** 2), 1e-9);
}
// Profil I: tegangan geser meloncat di sambungan badan–sayap sebesar bf/tw dan badan memikul sebagian besar geser
{
  const hw = ISEC.h - 2 * ISEC.tf;
  const V = 100e3;
  const web = shearAt('isec', ISEC, V, hw / 2 - 1e-9);
  const flange = shearAt('isec', ISEC, V, hw / 2 + 1e-9);
  near(web / flange, ISEC.bf / ISEC.tw, 1e-6);
  // gaya geser yang dipikul badan
  const webShare = integrate('isec', ISEC, (y) => (Math.abs(y) <= hw / 2 ? shearAt('isec', ISEC, V, y) : 0)) / V;
  assert.ok(webShare > 0.9, `badan seharusnya memikul >90% geser, dapat ${webShare}`);
}
// Von Mises: tarik murni = σ, geser murni = √3·τ; Tresca geser murni = 2τ (rasio 2/√3 terhadap von Mises)
{
  near(vonMises(100, 0), 100); near(vonMises(0, 100), Math.sqrt(3) * 100);
  near(vonMisesPlane(100, 0, 0), 100); near(vonMisesPlane(0, 0, 100), Math.sqrt(3) * 100);
  near(vonMisesPlane(80, 0, 50), vonMises(80, 50), 1e-12);
  near(tresca(0, 0, 100), 200); near(tresca(100, 0, 0), 100);
  near(tresca(0, 0, 100) / vonMisesPlane(0, 0, 100), 2 / Math.sqrt(3), 1e-9);
  // Tresca tidak pernah lebih kecil dari von Mises, dan paling jauh 2/√3 kali lebih besar
  for (const [sx, sy, t] of [[100, 50, 30], [-60, 40, 80], [200, -200, 0], [0, 0, 55]]) {
    const r = tresca(sx, sy, t) / vonMisesPlane(sx, sy, t);
    assert.ok(r >= 1 - 1e-9 && r <= 2 / Math.sqrt(3) + 1e-9, `rasio Tresca/von Mises ${r}`);
  }
}
// Tegangan utama: lingkaran Mohr
{
  const p = principal(100, 0, 0);
  near(p.s1, 100); assert.ok(Math.abs(p.s2) < 1e-9);
  const q = principal(80, -20, 40);
  near(q.center, 30); near(q.radius, Math.hypot(50, 40)); near(q.s1 + q.s2, 60, 1e-9);
  near(q.s1 * q.s2, 80 * -20 - 40 * 40, 1e-9); // determinan tak berubah
  // geser murni → tegangan utama ±τ
  const s = principal(0, 0, 70); near(s.s1, 70); near(s.s2, -70);
}
// Tiga rezim titik kritis von Mises pada profil I (nilai harapan dari hitungan tertutup, bukan dari keluaran kode):
//  (a) M kecil, V besar  → sumbu netral (τ badan memuncak di sana)
//  (b) M besar, V kecil  → serat terluar (σ memuncak, τ = 0)
//  (c) M dan V sama-sama besar → sambungan badan–sayap (σ besar DAN τ masih besar)
{
  const I = (100 * 200 ** 3 - 92 * 180 ** 3) / 12; // 21.954.667 mm⁴
  const hw = ISEC.h - 2 * ISEC.tf;
  const argmax = (M, V) => { const pr = profile('isec', ISEC, M, V, 800); let b = pr[0]; for (const q of pr) if (q.vm > b.vm) b = q; return b; };
  // (a)
  { const V = 200e3; const b = argmax(10e6, V);
    const Qna = 100 * 10 * 95 + (8 / 2) * 90 ** 2; const tau = V * Qna / (I * 8);
    assert.ok(Math.abs(b.y) < 1.2, `(a) puncak seharusnya di sumbu netral, dapat y=${b.y}`);
    near(b.vm, Math.sqrt(3) * tau, 1e-3); }
  // (b)
  { const M = 40e6; const b = argmax(M, 5e3);
    assert.ok(Math.abs(b.y) > ISEC.h / 2 - 1.2, `(b) puncak seharusnya di serat terluar, dapat y=${b.y}`);
    near(b.vm, M * 100 / I, 1e-2); }
  // (c)
  { const M = 60e6; const V = 200e3; const b = argmax(M, V);
    const sj = M * (hw / 2) / I; const tj = V * (100 * 10 * 95) / (I * 8);
    assert.ok(Math.abs(Math.abs(b.y) - hw / 2) < 1.2, `(c) puncak seharusnya di sambungan badan-sayap, dapat y=${b.y}`);
    near(b.vm, Math.sqrt(sj ** 2 + 3 * tj ** 2), 1e-3);
    // dan lebih besar dari kedua kandidat lain: serat terluar dan sumbu netral
    assert.ok(b.vm > M * 100 / I && b.vm > Math.sqrt(3) * (V * (100 * 10 * 95 + 4 * 90 ** 2) / (I * 8))); }
}
// Aliran geser badan–sayap: q = V·Qf/I dan kebutuhan las
{
  const V = 150e3;
  const f = webFlangeShearFlow(ISEC, V);
  near(f.Qf, 100 * 10 * 95, 1e-12); near(f.q, V * 95000 / f.I, 1e-12);
  // q juga sama dengan tegangan geser badan di sambungan × tebal badan
  const hw = ISEC.h - 2 * ISEC.tf;
  near(f.q, shearAt('isec', ISEC, V, hw / 2 - 1e-9) * ISEC.tw, 1e-6);
  // las yang dibutuhkan, dibandingkan dengan kapasitas las sudut dari modul kalkulator las
  const fvwd = weldDesignStrength('S355');
  near(fvwd, 241.2, 1e-3);
  const a = requiredThroat(f.q, fvwd, 2);
  const z = a * Math.SQRT2;
  const cap = filletCapacity({ z, l: 1000, n: 2, grade: 'S355' }); // 1000 mm panjang, dua las
  near(cap.totalKN * 1000 / 1000, f.q * 1, 1e-9); // kapasitas per mm = q
}
console.log('uji tegangan lolos');
