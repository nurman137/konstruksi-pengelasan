// Jalankan: node tests/bejana.test.mjs
import assert from 'node:assert/strict';
import { hoopStress, longStress, asmeCylinder, asmeEllipsoid, asmeHemisphere, mawpCylinder, mawpEllipsoid, en13445Cylinder, standardPlate, designVessel, mawpWithPlate, E_JOINT, PLATES } from '../js/bejana.js';

// Pembanding relatif murni
const near = (a, b, tol = 1e-6) => assert.ok(Math.abs(a - b) <= tol * Math.abs(b), `${a} != ${b} (toleransi relatif ${tol})`);

// Hitungan tangan: P = 1,6 MPa, Di = 1000 (R = 500), S = 138, E = 0,85
{
  const c = asmeCylinder(1.6, 500, 138, 0.85);
  near(c.tCirc, 800 / (117.3 - 0.96), 1e-12); // 6,8767 mm
  near(c.tCirc, 6.8767, 1e-4);
  near(c.tLong, 800 / (234.6 + 0.64), 1e-12); // 3,4009 mm
  near(c.tLong, 3.4009, 1e-4);
  assert.equal(c.governs, 'keliling'); assert.equal(c.valid, true); near(c.t, c.tCirc, 1e-12);
  // tegangan keliling sekitar dua kali tegangan memanjang → tebal keliling sekitar dua kali tebal memanjang
  near(c.tCirc / c.tLong, 2.022, 2e-3);
  // tutup elips 2:1 hampir setebal silinder; setengah bola hampir setengahnya
  near(asmeEllipsoid(1.6, 1000, 138, 0.85), 1600 / (234.6 - 0.32), 1e-12);
  near(asmeEllipsoid(1.6, 1000, 138, 0.85), 6.829, 1e-3);
  assert.ok(Math.abs(asmeEllipsoid(1.6, 1000, 138, 0.85) / c.tCirc - 1) < 0.01);
  near(asmeHemisphere(1.6, 500, 138, 0.85) / c.tCirc, 0.4966, 2e-3);
}
// Balikan: tekanan kerja dari tebal hasil hitungan kembali ke tekanan desain
for (const [P, R, S, E] of [[1.6, 500, 138, 0.85], [0.5, 800, 120, 1.0], [2.5, 300, 160, 0.7]]) {
  const t = asmeCylinder(P, R, S, E).tCirc;
  near(mawpCylinder(t, R, S, E), P, 1e-12);
  const te = asmeEllipsoid(P, 2 * R, S, E);
  near(mawpEllipsoid(te, 2 * R, S, E), P, 1e-12);
  // setara tegangan membran pada jari-jari efektif R + 0,6·t:  σ = P·(R + 0,6t)/(t·E) = S
  near((P * (R + 0.6 * t)) / (t * E), S, 1e-12);
}
// Tegangan membran: keliling dua kali memanjang, dan σ = P·r/t
near(hoopStress(1.6, 500, 7), 1.6 * 500 / 7, 1e-12);
near(hoopStress(1.6, 500, 7) / longStress(1.6, 500, 7), 2, 1e-12);
// EN 13445-3: setara tegangan membran pada jari-jari rata-rata: f·z = p·(Di + e)/(2·e)
{
  const p = 1.6; const Di = 1000; const f = 138; const z = 0.85;
  const e = en13445Cylinder(p, Di, f, z);
  near(f * z, (p * (Di + e)) / (2 * e), 1e-12);
  // ASME dan EN hampir sama untuk dinding tipis (selisih kecil karena R+0,6t lawan jari-jari rata-rata)
  const a = asmeCylinder(p, Di / 2, f, z).tCirc;
  assert.ok(Math.abs(e / a - 1) < 0.01, `ASME ${a} vs EN ${e}`);
}
// Efisiensi sambungan: makin rendah E, makin tebal dinding. Contoh: E 1,0 / 0,85 / 0,70 → 5,84 / 6,88 / 8,36 mm
{
  const t = (E) => asmeCylinder(1.6, 500, 138, E).tCirc;
  near(t(1.0), 5.8377, 1e-4); near(t(0.85), 6.8767, 1e-4); near(t(0.7), 8.3647, 1e-4);
  assert.ok(t(1.0) < t(0.85) && t(0.85) < t(0.7));
  near(t(0.7) / t(1.0), 1.4329, 1e-3);
  assert.deepEqual(Object.values(E_JOINT).map((x) => x.E), [1.0, 0.85, 0.7]);
}
// Batas keberlakuan: tekanan di atas 0,385·S·E atau dinding lebih dari R/2
assert.equal(asmeCylinder(0.385 * 138 * 0.85 * 1.01, 500, 138, 0.85).valid, false);
assert.equal(asmeCylinder(1.0, 500, 138, 1.0).valid, true);
// Tebal pelat standar dan korosi
assert.equal(standardPlate(6.88), 8); assert.equal(standardPlate(8), 8); assert.equal(standardPlate(8.01), 10); assert.equal(standardPlate(41), null);
assert.ok(PLATES.every((p, i) => i === 0 || p > PLATES[i - 1]));
{
  const d = designVessel({ P: 1.6, Di: 1000, S: 138, E: 0.85, c: 3 });
  // kondisi berkorosi: jari-jari 503 → t = 1,6·503 / (117,3 − 0,96) + 3 nominal
  near(d.cyl.t, (1.6 * 503) / (117.3 - 0.96), 1e-12);
  near(d.shellNominal, d.cyl.t + 3, 1e-12);
  assert.equal(d.shellPlate, standardPlate(d.shellNominal));
  // pelat yang dipilih memenuhi tekanan desain (setelah dikurangi korosi)
  assert.ok(mawpWithPlate({ t: d.shellPlate, Di: 1000, S: 138, E: 0.85, c: 3 }) >= 1.6);
  // tanpa korosi: hasil sama dengan hitungan tangan
  near(designVessel({ P: 1.6, Di: 1000, S: 138, E: 0.85, c: 0 }).cyl.t, 6.8767, 1e-4);
  // pelat satu tingkat lebih tipis dari yang dipilih tidak cukup
  const thinner = PLATES[PLATES.indexOf(d.shellPlate) - 1];
  assert.ok(mawpWithPlate({ t: thinner, Di: 1000, S: 138, E: 0.85, c: 3 }) < 1.6);
}
console.log('uji bejana lolos');
