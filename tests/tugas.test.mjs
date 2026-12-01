// Jalankan: node tests/tugas.test.mjs
import assert from 'node:assert/strict';
import { generateP1, keyBeam, judge, normalizeNim, E_BAJA } from '../js/tugas.js';
import { convert } from '../js/units.js';

const near = (a, b, tol = 1e-6) => assert.ok(Math.abs(a - b) <= tol * Math.max(1, Math.abs(b)), `${a} != ${b}`);

// Kunci analitik: balok 50×100, L = 2000, P = 10 kN di tengah
{
  const k = keyBeam({ kind: 'titik', L: 2000, b: 50, h: 100, load: 10000 });
  near(k.I, 50 * 100 ** 3 / 12); near(k.W, 50 * 100 ** 2 / 6);
  near(k.R, 5000); near(k.M, 10000 * 2000 / 4);
  near(k.sigma, (10000 * 2000 / 4) / (50 * 100 ** 2 / 6));
  near(k.delta, (10000 * 2000 ** 3) / (48 * E_BAJA * (50 * 100 ** 3 / 12)));
}
// Beban merata: M = wL²/8, δ = 5wL⁴/(384EI)
{
  const k = keyBeam({ kind: 'merata', L: 3000, b: 60, h: 120, load: 5 });
  near(k.M, 5 * 3000 ** 2 / 8); near(k.R, 7500);
}
// Deterministik: NIM sama → soal sama; spasi dan huruf kecil dinormalkan
{
  const a = generateP1('2301001');
  const b = generateP1(' 2301001 ');
  assert.deepEqual(a, b);
  assert.equal(normalizeNim(' ab 12 '), 'AB12');
}
// Variasi dan batas kewajaran untuk banyak NIM
{
  const seen = new Set();
  for (let i = 0; i < 300; i++) {
    const t = generateP1(String(2301000 + i));
    for (const c of [t.A, t.B]) {
      assert.ok(c.key.sigma >= 20 && c.key.sigma <= 160, 'sigma di luar batas');
      assert.ok(c.key.delta >= 0.5 && c.key.delta <= c.L / 150, 'lendutan di luar batas');
      assert.ok(c.L >= 12 * c.h && c.h > c.b);
    }
    seen.add(JSON.stringify([t.A.L, t.A.b, t.A.h, t.A.load, t.B.load]));
  }
  assert.ok(seen.size > 100, `variasi terlalu sedikit: ${seen.size}`);
}
// Umpan balik
{
  assert.equal(judge(100, 100, 5, 'sigma').status, 'ok');
  assert.equal(judge(103, 100, 5, 'sigma').status, 'ok');
  assert.match(judge(100000, 100, 5, 'sigma').msg, /1000 kali/);
  assert.match(judge(0.1, 100, 5, 'delta').msg, /1000 kali/);
  assert.match(judge(150, 100, 5, 'sigma').msg, /singularitas/);
  assert.match(judge(60, 100, 5, 'sigma').msg, /perhalus mesh/);
  assert.equal(judge(NaN, 100, 5, 'sigma').status, 'kosong');
}
// Konversi satuan
{
  near(convert(1, 'tegangan', 'MPa', 'N/mm²'), 1);
  near(convert(1, 'tegangan', 'kN/mm²', 'MPa'), 1000);
  near(convert(1, 'momen', 'kN·m', 'N·mm'), 1e6);
  near(convert(2.5, 'gaya', 'kN', 'N'), 2500);
  near(convert(1500, 'panjang', 'mm', 'm'), 1.5);
}
console.log('uji tugas dan satuan lolos');
