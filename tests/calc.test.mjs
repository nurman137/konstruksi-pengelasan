// Jalankan: node tests/calc.test.mjs
import assert from 'node:assert/strict';
import { beamAnalysis, filletCapacity } from '../js/calc.js';

const near = (a, b, tol = 1e-3) => assert.ok(Math.abs(a - b) <= tol, `${a} != ${b}`);

// Beban titik di tengah: RA = RB = P/2, Mmaks = P·L/4
{
  const r = beamAnalysis({ L: 6, P: 30, a: 3, w: 0 });
  near(r.RA, 15); near(r.RB, 15); near(r.Mmax, 45, 0.05); near(r.xMmax, 3, 0.05);
}
// Beban titik tidak di tengah: Mmaks = P·a·b/L, RA = P·b/L
{
  const r = beamAnalysis({ L: 6, P: 30, a: 2, w: 0 });
  near(r.RA, 20); near(r.RB, 10); near(r.Mmax, (30 * 2 * 4) / 6, 0.05);
}
// Beban merata saja: Mmaks = w·L²/8
{
  const r = beamAnalysis({ L: 8, P: 0, a: 4, w: 10 });
  near(r.RA, 40); near(r.Mmax, (10 * 64) / 8, 0.05);
}
// Kesetimbangan gabungan
{
  const r = beamAnalysis({ L: 7, P: 25, a: 2.5, w: 6 });
  near(r.RA + r.RB, 25 + 6 * 7);
}
// Las sudut: contoh di materi (S355, z = 6 mm, 2 las × 100 mm) ≈ 205 kN
{
  const c = filletCapacity({ z: 6, l: 100, n: 2, grade: 'S355' });
  near(c.a, 4.243, 0.001); near(c.fvwd, 241.2, 0.1); near(c.totalKN, 204.7, 0.2);
  assert.ok(c.okA && c.okL);
}
// Peringatan dimensi minimum
{
  const c = filletCapacity({ z: 3, l: 25, n: 1, grade: 'S235' });
  assert.equal(c.okA, false); assert.equal(c.okL, false);
}
console.log('semua uji lolos');
