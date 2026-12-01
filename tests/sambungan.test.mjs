// Jalankan: node tests/sambungan.test.mjs
import assert from 'node:assert/strict';
import { polygonArea, validateGroove, grooveSection, massPerMeter, fullStrengthThroat, xSavingPercent, doubleFilletArea, FY } from '../js/sambungan.js';
import { filletCapacity } from '../js/calc.js';

const near = (a, b, tol = 1e-6) => assert.ok(Math.abs(a - b) <= tol * Math.abs(b), `${a} != ${b} (toleransi relatif ${tol})`);

// Tali sepatu: persegi 3×4 dan segitiga
near(polygonArea([{ x: 0, y: 0 }, { x: 3, y: 0 }, { x: 3, y: 4 }, { x: 0, y: 4 }]), 12);
near(polygonArea([{ x: 0, y: 0 }, { x: 4, y: 0 }, { x: 0, y: 3 }]), 6);

// Luas rumus tertutup harus sama dengan luas poligon yang digambar (dua jalan berbeda ke angka yang sama)
{
  let n = 0;
  for (let t = 4; t <= 40; t += 4) for (const alpha of [30, 45, 60, 75, 90]) for (const b of [0, 1, 2, 4]) for (const c of [0, 1, 2]) {
    for (const kind of ['I', 'V', 'X']) {
      const p = { t, alpha, b, c };
      if (validateGroove(kind, p).length) continue;
      const s = grooveSection(kind, p);
      if (s.area === 0) continue; // alur I dengan celah nol tidak punya luas
      near(polygonArea(s.polygons[0]), s.area, 1e-9);
      n++;
    }
  }
  assert.ok(n > 800, `terlalu sedikit kasus diperiksa: ${n}`);
}

// Contoh tangan (t = 20, α = 60°, b = 2, c = 2): V = 227,06 mm²; X = 133,53 mm²
{
  const p = { t: 20, alpha: 60, b: 2, c: 2 };
  const v = grooveSection('V', p); const x = grooveSection('X', p);
  const w9 = 9 * Math.tan(Math.PI / 6);
  near(v.area, 18 * (2 + 18 * Math.tan(Math.PI / 6)) + 4, 1e-12);
  near(v.area, 227.06, 1e-4); near(x.area, 133.53, 1e-3);
  near(x.area, 2 * 9 * (2 + w9) + 4, 1e-12);
  near(xSavingPercent(p), 41.2, 2e-3);
  near(massPerMeter(v.area), 1.7824, 1e-3); // kg/m
}
// Volume alur V (b = 0, c = 0) sebanding dengan t²: tebal dua kali → empat kali
{
  const a1 = grooveSection('V', { t: 10, alpha: 60, b: 0, c: 0 }).area;
  const a2 = grooveSection('V', { t: 20, alpha: 60, b: 0, c: 0 }).area;
  near(a2 / a1, 4, 1e-12);
  // sudut lebih sempit → volume lebih kecil, dan alur X selalu lebih hemat dari V pada tebal yang sama
  assert.ok(grooveSection('V', { t: 20, alpha: 40, b: 2, c: 2 }).area < grooveSection('V', { t: 20, alpha: 60, b: 2, c: 2 }).area);
  for (const t of [10, 16, 25, 40]) assert.ok(xSavingPercent({ t, alpha: 60, b: 2, c: 2 }) > 0);
  // penghematan X terhadap V makin besar pada pelat makin tebal
  assert.ok(xSavingPercent({ t: 40, alpha: 60, b: 2, c: 2 }) > xSavingPercent({ t: 10, alpha: 60, b: 2, c: 2 }));
}
// Alur I: luas = celah × tebal
near(grooveSection('I', { t: 5, alpha: 0, b: 2, c: 0 }).area, 10, 1e-12);

// Validasi
assert.deepEqual(validateGroove('V', { t: 20, alpha: 60, b: 2, c: 2 }), []);
assert.ok(validateGroove('V', { t: 10, alpha: 60, b: 2, c: 10 }).some((e) => /tinggi akar/i.test(e)));
assert.ok(validateGroove('X', { t: 10, alpha: 200, b: 2, c: 2 }).some((e) => /Sudut apit/.test(e)));
assert.ok(validateGroove('I', { t: 0, alpha: 0, b: 1, c: 0 }).length > 0);

// Las sudut ganda yang menyamai pelat: a/t = fy / (2·fvw,d)  (S235 ≈ 0,565; S275 ≈ 0,588; S355 ≈ 0,736)
{
  near(fullStrengthThroat('S355', 10).a, 3550 / (2 * 241.2), 2e-3);
  near(fullStrengthThroat('S355', 10).a / 10, 0.736, 2e-3);
  near(fullStrengthThroat('S275', 10).a / 10, 0.588, 2e-3);
  near(fullStrengthThroat('S235', 10).a / 10, 0.565, 2e-3);
  // kapasitas yang dihitung modul kalkulator las dengan z = a√2 harus sama dengan kuat pelat: dua modul, satu jawaban
  for (const grade of ['S235', 'S275', 'S355']) {
    for (const t of [6, 10, 20]) {
      const f = fullStrengthThroat(grade, t);
      const cap = filletCapacity({ z: f.z, l: 1000, n: 2, grade }); // dua las, panjang 1000 mm
      near(cap.totalKN, FY[grade] * t, 1e-9); // N/mm × 1000 mm / 1000 = kN
    }
  }
  // sebanding dengan tebal
  near(fullStrengthThroat('S355', 20).a, 2 * fullStrengthThroat('S355', 10).a, 1e-12);
}
// Luas dua las sudut = z² (dua segitiga siku-siku sama kaki); leg dua kali → luas empat kali, padahal kapasitas hanya dua kali
{
  near(doubleFilletArea(6), 36, 1e-12);
  near(doubleFilletArea(12) / doubleFilletArea(6), 4, 1e-12);
  const cap = (z) => filletCapacity({ z, l: 1000, n: 2, grade: 'S355' }).totalKN;
  near(cap(12) / cap(6), 2, 1e-9);
  // pada pelat tebal, las sudut ganda berkekuatan penuh memakai logam las lebih banyak daripada alur X atau V penetrasi penuh
  const t = 20; const z = fullStrengthThroat('S355', t).z;
  assert.ok(doubleFilletArea(z) > grooveSection('V', { t, alpha: 60, b: 2, c: 2 }).area);
  assert.ok(grooveSection('V', { t, alpha: 60, b: 2, c: 2 }).area > grooveSection('X', { t, alpha: 60, b: 2, c: 2 }).area);
}
console.log('uji sambungan lolos');
