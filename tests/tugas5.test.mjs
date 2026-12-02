// Jalankan: node tests/tugas5.test.mjs
import assert from 'node:assert/strict';
import { basquinB, lifeFromAmp, ampFromLife, keyFatigue, generateP5, judgeLife, lifeSensitivity, FAT_WELD } from '../js/tugas5.js';
import { ktHole } from '../js/tugas2.js';

const near = (a, b, tol = 1e-6) => assert.ok(Math.abs(a - b) <= tol * Math.abs(b), `${a} != ${b} (toleransi relatif ${tol})`);

// Kurva S-N: dua titik acuan harus kembali tepat
{
  const b = basquinB(450, 210);
  near(b, Math.log10(210 / 450) / 3, 1e-12); near(b, -0.11033, 1e-3);
  const mat = { S1000: 450, b };
  near(lifeFromAmp(450, mat), 1000, 1e-12); near(lifeFromAmp(210, mat), 1e6, 1e-9);
  near(ampFromLife(lifeFromAmp(300, mat), mat), 300, 1e-12);
  assert.ok(lifeFromAmp(250, mat) > lifeFromAmp(300, mat));
}
// Hitungan tangan: W=100, d=30 (r=0,3), t=10, F=35000 → σnet = 35000/(70·10) = 50 MPa
{
  const k = keyFatigue({ W: 100, d: 30, t: 10, F: 35000, S1000: 450, S1e6: 210 });
  near(k.sigmaNet, 50, 1e-12);
  const Kt = 3 - 3.14 * 0.3 + 3.667 * 0.09 - 1.527 * 0.027; near(k.Kt, Kt, 1e-12); near(k.Kt, 2.3468, 1e-4);
  near(k.sigLocal, 50 * Kt, 1e-12);
  // N = 1000·(σ/450)^(1/b) dihitung terpisah
  near(k.N, 1000 * Math.pow(50 * Kt / 450, 3 / Math.log10(210 / 450)), 1e-9);
  near(k.exponent, 9.064, 1e-3);
  // las tumpul: σ gross = 35000/(100·10) = 35 MPa; las FAT 90 pada Δσ = 70
  near(k.sigGross, 35, 1e-12);
  near(k.Nweld, 2e6 * (90 / 70) ** 3, 1e-12);
  near(k.ratioHoleWeld, k.N / k.Nweld, 1e-12);
  // kepekaan: tegangan 10% lebih rendah → umur ×(0,9)^-9,19
  near(lifeSensitivity(0.9, k.exponent), 0.9 ** -k.exponent, 1e-12);
  near(lifeFromAmp(k.sigLocal * 0.9, k.mat) / k.N, lifeSensitivity(0.9, k.exponent), 1e-9);
}
// Pembangkit soal: deterministik, rentang wajar, tanpa soal kembar untuk NIM berbeda
{
  const a = generateP5('2025123456'); const a2 = generateP5(' 2025123456 ');
  assert.deepEqual(a.key, a2.key);
  const seen = new Set();
  for (let i = 0; i < 60; i++) {
    const p = generateP5(String(2025000000 + i * 7919));
    seen.add(`${p.W}|${p.d}|${p.t}|${p.F}|${p.S1000}|${p.S1e6}`);
    assert.ok(p.key.N >= 5e4 && p.key.N <= 2e6);
    assert.ok(p.key.ratioHoleWeld >= 0.1 && p.key.ratioHoleWeld <= 10);
    near(p.key.Kt, ktHole(p.d / p.W), 1e-12);
    assert.ok(p.F % 100 === 0 && p.d < p.W);
  }
  assert.ok(seen.size > 40, `variasi soal rendah: ${seen.size}`);
}
// Penilaian umur: pita faktor 3
{
  assert.equal(judgeLife(1e5, 1e5).status, 'ok');
  assert.equal(judgeLife(2.9e5, 1e5).status, 'ok');
  assert.equal(judgeLife(3.5e5, 1e5).status, 'periksa');
  assert.match(judgeLife(3.5e5, 1e5).msg, /terlalu panjang/);
  assert.equal(judgeLife(2.5e4, 1e5).status, 'periksa');
  assert.match(judgeLife(2.5e4, 1e5).msg, /terlalu pendek/);
  assert.equal(judgeLife(1e8, 1e5).status, 'salah');
  assert.equal(judgeLife(NaN, 1e5).status, 'kosong');
  assert.equal(FAT_WELD, 90);
}
console.log('uji P5 lolos');
