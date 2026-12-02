// Jalankan: node tests/tugas7.test.mjs
import assert from 'node:assert/strict';
import { keyVessel, generateP7, judgeP7, SIG_Y } from '../js/tugas7.js';

const near = (a, b, tol = 1e-6) => assert.ok(Math.abs(a - b) <= tol * Math.abs(b), `${a} != ${b} (toleransi relatif ${tol})`);

// Hitungan tangan: P=1,6, Di=1000, S=138, E=0,85, c=3, a=3, Kmat=80, 100 siklus/hari
// R = 503; t hitung = 1,6·503/(117,3 − 0,96) = 6,9178; nominal = 9,9178 → pelat 10 mm; tnet = 7
// σ = 1,6·(503 + 3,5)/7 = 115,771 MPa
{
  const k = keyVessel({ P: 1.6, Di: 1000, S: 138, E: 0.85, c: 3, a: 3, Kmat: 80, nDay: 100 });
  near(k.tReq, 804.8 / 116.34, 1e-9); near(k.tReq, 6.9178, 1e-4);
  assert.equal(k.plate, 10); assert.equal(k.tnet, 7);
  near(k.sigma, (1.6 * 506.5) / 7, 1e-12); near(k.sigma, 115.771, 1e-5);
  near(k.N, 2e6 * (90 / k.sigma) ** 3, 1e-12); near(k.N, 2e6 * (90 / 115.771) ** 3, 1e-4);
  near(k.years, k.N / 36500, 1e-12);
  near(k.Kapp, 1.12 * k.sigma * Math.sqrt(Math.PI * 0.003), 1e-12); near(k.Kapp, 12.585, 1e-3);
  near(k.aC, (1 / Math.PI) * (80 / (1.12 * k.sigma)) ** 2 * 1000, 1e-12); near(k.aC, 120.8, 5e-3);
  near(k.sigTot, k.sigma + SIG_Y, 1e-12);
  // K pada σ + σy dan a_c pada σ + σy konsisten: K(a_c) = Kmat
  near(1.12 * k.sigTot * Math.sqrt(Math.PI * k.aCres / 1000), 80, 1e-9);
  assert.ok(k.aCres < k.aC / 5, 'tegangan sisa memperkecil cacat kritis banyak');
  // radiografi penuh: E = 1,0 → pelat lebih tipis; penghematan tercatat
  near(k.saving, 1 - k.plateFull / k.plate, 1e-12);
  assert.ok(k.plateFull <= k.plate);
  assert.equal(keyVessel({ P: 1.6, Di: 1000, S: 138, E: 1.0, c: 3, a: 3, Kmat: 80, nDay: 100 }).saving, 0);
  // siklus per hari dua kali → umur separuh
  near(keyVessel({ P: 1.6, Di: 1000, S: 138, E: 0.85, c: 3, a: 3, Kmat: 80, nDay: 200 }).years, k.years / 2, 1e-12);
}
// Pembangkit soal
{
  const a = generateP7('2301001'); const b = generateP7(' 2301001 ');
  assert.deepEqual(a.key, b.key);
  const seen = new Set();
  for (let i = 0; i < 80; i++) {
    const p = generateP7(String(2025000000 + i * 104729));
    seen.add(JSON.stringify([p.P, p.Di, p.S, p.E, p.c, p.a, p.Kmat, p.nDay, p.lifeReq]));
    assert.ok(p.key.plate && p.key.plate <= 40 && p.key.years >= 5 && p.key.years <= 80);
    assert.ok(p.key.aC > p.a && p.key.aCres > 0.5);
    assert.equal(p.passFatigue, p.key.years >= p.lifeReq);
    assert.ok(p.key.sigma <= p.S / p.E * 1.2, 'tegangan wajar terhadap S');
  }
  assert.ok(seen.size > 70, `variasi rendah: ${seen.size}`);
}
// Penilaian
{
  assert.equal(judgeP7(10, 10, 2).status, 'ok'); assert.equal(judgeP7(10.19, 10, 2).status, 'ok');
  assert.equal(judgeP7(10.5, 10, 2).status, 'periksa'); assert.equal(judgeP7(10000, 10, 2).status, 'salah'); assert.equal(judgeP7(NaN, 10, 2).status, 'kosong');
}
console.log('uji P7 lolos');
