// Jalankan: node tests/tegangan-sisa.test.mjs
import assert from 'node:assert/strict';
import { residualBalance, deltaTYield, restrainedStress, heatInput, afterRelief, localMax, PROCESS_K, ALPHA_STEEL, E_STEEL } from '../js/tegangan-sisa.js';
const near = (a, b, tol = 1e-6) => assert.ok(Math.abs(a - b) <= tol * Math.abs(b), `${a} != ${b} (toleransi relatif ${tol})`);

// Kesetimbangan: W = 200, zona tarik 20 mm dengan σt = 355 → σc = 355·20/180 = 39,444
{
  const r = residualBalance({ W: 200, b: 20, sigY: 355 });
  near(r.st, 355, 1e-12); near(r.sc, 39.4444, 1e-5);
  // gaya total nol
  near(r.st * 20, r.sc * 180, 1e-12);
  // zona tarik lebih lebar → tekan makin besar; η = 0,5 → separuh
  assert.ok(residualBalance({ W: 200, b: 60, sigY: 355 }).sc > r.sc);
  near(residualBalance({ W: 200, b: 20, sigY: 355, eta: 0.5 }).sc, r.sc / 2, 1e-12);
  // pelat sempit (b mendekati W): tekan membesar tanpa batas (peringatan tekuk di UI)
  assert.ok(residualBalance({ W: 200, b: 190, sigY: 355 }).sc > 355);
}
// ΔT luluh: 355 / (210000·12e-6) = 140,87 K; pada ΔT yang lebih besar tegangan dibatasi luluh
near(deltaTYield(355), 355 / (E_STEEL * ALPHA_STEEL), 1e-12); near(deltaTYield(355), 140.87, 1e-4);
near(restrainedStress(70, 355), 210000 * 12e-6 * 70, 1e-12); near(restrainedStress(70, 355), 176.4, 1e-4);
near(restrainedStress(500, 355), 355, 1e-12);
// Masukan panas: MAG 24 V, 200 A, 5 mm/s, k = 0,8 → 0,8·24·200/(5·1000) = 0,768 kJ/mm
near(heatInput({ U: 24, I: 200, v: 5, k: PROCESS_K[135].k }), 0.768, 1e-12);
near(heatInput({ U: 24, I: 200, v: 5, k: 0.6 }) / heatInput({ U: 24, I: 200, v: 5, k: 0.8 }), 0.75, 1e-12);
near(heatInput({ U: 24, I: 200, v: 10, k: 0.8 }), 0.384, 1e-12); // kecepatan dua kali → masukan panas separuh
// Pengurangan tegangan sisa
near(afterRelief(355, 0.6), 142, 1e-12); near(afterRelief(355, 0), 355, 1e-12);
// Tegangan lokal: beban 100 + sisa 355 melebihi luluh → dibatasi 355 dan ditandai meluluh
{
  const r = localMax({ sigMaxLoad: 100, sigRes: 355, sigY: 355 });
  assert.equal(r.raw, 455); assert.equal(r.local, 355); assert.equal(r.yields, true);
  const q = localMax({ sigMaxLoad: 100, sigRes: 142, sigY: 355 });
  assert.equal(q.local, 242); assert.equal(q.yields, false);
}
console.log('uji tegangan sisa lolos');
