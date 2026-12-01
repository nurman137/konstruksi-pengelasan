// Jalankan: node tests/material.test.mjs
import assert from 'node:assert/strict';
import { MATERIALS, sampleCurve, stressAt, strainAtStress, keyPoints, stateAt, unload, tensileBar } from '../js/material.js';

const near = (a, b, tol = 1e-6) => assert.ok(Math.abs(a - b) <= tol * Math.abs(b), `${a} != ${b} (toleransi relatif ${tol})`);

for (const [id, m] of Object.entries(MATERIALS)) {
  const pts = sampleCurve(m);
  // regangan naik monoton
  for (let i = 1; i < pts.length; i++) assert.ok(pts[i].eps >= pts[i - 1].eps, `${id}: eps tidak monoton di ${i}`);
  // daerah elastis: kemiringan awal = E
  const p = pts[1];
  near(p.sigma / p.eps, m.E, 1e-6);
  // tegangan maksimum = Rm, dicapai sebelum patah, dan tegangan turun sesudahnya (necking)
  const k = keyPoints(m, pts);
  near(k.rm.sigma, m.Rm, 1e-6);
  assert.ok(k.rm.eps < k.fracture.eps);
  assert.ok(k.fracture.sigma < m.Rm);
  // luluh sebelum Rm, Rm > Re
  assert.ok(m.Rm > m.Re && k.yield.eps < k.rm.eps);
  // patah tepat di regangan A yang tercantum; data harus konsisten (regangan seragam < A), tidak ditimpa diam-diam
  near(k.fracture.eps, m.A, 1e-9);
  assert.ok(k.rm.eps < m.A - 0.005, `${id}: regangan di Rm (${k.rm.eps.toFixed(3)}) tidak lebih kecil dari A`);
  // tidak ada tegangan negatif
  assert.ok(pts.every((q) => q.sigma >= 0));
}

// Baja dengan dataran luluh: tegangan konstan di Re antara εy dan εsh
{
  const m = MATERIALS.S355;
  const pts = sampleCurve(m);
  near(stressAt(pts, m.Re / m.E), 355, 1e-6);
  near(stressAt(pts, (m.Re / m.E + m.epsSh) / 2), 355, 1e-6);
  near(stressAt(pts, 0.001), 210, 1e-6); // elastis: 210000 × 0,001
  assert.ok(stressAt(pts, 0.08) > 355);
  assert.equal(stateAt(m, pts, 0.0005).id, 'elastis');
  assert.equal(stateAt(m, pts, 0.01).id, 'plastis');
  assert.equal(stateAt(m, pts, 0.16).id, 'necking');
  assert.equal(stateAt(m, pts, 0.5).id, 'patah');
}
// Luluh offset: regangan sisa setelah dilepas dari Rp0,2 ≈ 0,2%
{
  for (const id of ['S690', 'AL6082', 'AL6082HAZ']) {
    const m = MATERIALS[id];
    const pts = sampleCurve(m);
    const e = strainAtStress(pts, m.Re);
    near(e - m.Re / m.E, 0.002, 0.02); // toleransi 2% dari nilai (interpolasi)
    near(unload(m, pts, e).permanent, 0.002, 0.02);
  }
}
// Beban dilepas di daerah elastis tidak meninggalkan regangan sisa
{
  const m = MATERIALS.S355;
  const pts = sampleCurve(m);
  assert.ok(unload(m, pts, 0.001).permanent < 1e-9);
  const u = unload(m, pts, 0.05);
  near(u.sigma, stressAt(pts, 0.05)); near(u.permanent, 0.05 - u.sigma / m.E);
}
// Aluminium: pada tegangan sama, regangan elastis 3× baja
{
  near((100 / MATERIALS.AL6082.E) / (100 / MATERIALS.S355.E), 3);
}
// HAZ lebih lemah dari kondisi utuh
{
  assert.ok(MATERIALS.AL6082HAZ.Re < 0.6 * MATERIALS.AL6082.Re);
}
// Batang tarik: F = 50 kN, A = 200 mm², L = 1000 mm, S355
{
  const r = tensileBar(MATERIALS.S355, { F: 50, A: 200, L: 1000 });
  near(r.sigma, 250); near(r.eps, 250 / 210000); near(r.dL, (250 / 210000) * 1000); near(r.util, 250 / 355);
  assert.equal(r.yielded, false);
  assert.equal(tensileBar(MATERIALS.S355, { F: 100, A: 200, L: 1000 }).yielded, true);
}
console.log('uji material lolos');
