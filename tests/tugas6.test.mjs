// Jalankan: node tests/tugas6.test.mjs
import assert from 'node:assert/strict';
import { keyFatigueJoint, generateP6, judgeP6 } from '../js/tugas6.js';

const near = (a, b, tol = 1e-6) => assert.ok(Math.abs(a - b) <= tol * Math.abs(b), `${a} != ${b} (toleransi relatif ${tol})`);

// Hitungan tangan: W=100, t=10 (A=1000 mm²), FAT 90, dua blok
// blok 1: Fmax 120 kN, Fmin 20 kN → Δσ = 100 MPa; N = 2e6·(0,9)³ = 1.458.000; n = 14.580 → D = 0,01
// blok 2: Fmax 80 kN, Fmin 0 → Δσ = 80; N = 2e6·(90/80)³ = 2.847.656,25; n = 28.476,5625 → D = 0,01
{
  const k = keyFatigueJoint({ W: 100, t: 10, blocks: [{ Fmax: 120000, Fmin: 20000, n: 14580 }, { Fmax: 80000, Fmin: 0, n: 28476.5625 }], FAT: 90, k: 2 });
  near(k.A, 1000, 1e-12);
  near(k.rows[0].smax, 120, 1e-12); near(k.rows[0].smin, 20, 1e-12); near(k.rows[0].range, 100, 1e-12);
  near(k.rows[0].N, 1458000, 1e-12); near(k.rows[1].N, 2847656.25, 1e-12);
  near(k.rows[0].D, 0.01, 1e-12); near(k.rows[1].D, 0.01, 1e-12);
  near(k.D, 0.02, 1e-12); near(k.years, 50, 1e-12);
  // Δσeq = ((n1·100³ + n2·80³)/(n1+n2))^(1/3)
  near(k.deq, Math.cbrt((14580 * 1e6 + 28476.5625 * 512000) / (14580 + 28476.5625)), 1e-12);
  // dua kelas naik → umur ×1,122^6 = 10^(6/20) = 1,9953
  near(k.gain, 10 ** 0.3, 1e-12); near(k.gain, 1.9953, 1e-4); near(k.yearsImproved, 50 * 10 ** 0.3, 1e-12);
  // Δσeq ekuivalen: n_total siklus pada Δσeq memberi kerusakan sama
  const ntot = 14580 + 28476.5625; near(ntot / (2e6 * (90 / k.deq) ** 3), k.D, 1e-9);
  assert.equal(k.big.range, 100);
  // R tidak mengurangi rentang: Fmin positif memperkecil Δσ hanya lewat selisih, bukan lewat rasio
  near(k.rows[0].range, k.rows[0].smax - k.rows[0].smin, 1e-12);
}
// Pembangkit soal
{
  const a = generateP6('2301001'); const b = generateP6(' 2301001 ');
  assert.deepEqual(a.key, b.key);
  const seen = new Set();
  for (let i = 0; i < 80; i++) {
    const p = generateP6(String(2025000000 + i * 104729));
    seen.add(JSON.stringify([p.W, p.t, p.FAT, p.blocks.map((x) => x.Fmax)]));
    assert.ok(p.key.years >= 6 && p.key.years <= 40);
    assert.ok([112, 90, 80].includes(p.FAT)); assert.ok([2, 4].includes(p.k));
    assert.ok(p.key.rows.every((r) => r.smax < 355 && r.range > 0 && r.n >= 1000));
    near(p.key.D, p.key.rows.reduce((s, r) => s + r.n / r.N, 0), 1e-12);
    near(p.key.years, 1 / p.key.D, 1e-12);
  }
  assert.ok(seen.size > 60, `variasi rendah: ${seen.size}`);
}
// Penilaian
{
  assert.equal(judgeP6(50, 50, 2).status, 'ok');
  assert.equal(judgeP6(50.9, 50, 2).status, 'ok');
  assert.equal(judgeP6(52, 50, 2).status, 'periksa');
  assert.equal(judgeP6(50000, 50, 2).status, 'salah');
  assert.match(judgeP6(400, 50, 2).msg, /faktor 2, pangkat 3/);
  assert.equal(judgeP6(NaN, 50, 2).status, 'kosong');
}
console.log('uji P6 lolos');
