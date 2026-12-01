// Jalankan: node tests/tugas4.test.mjs
import assert from 'node:assert/strict';
import { generateP4, keyLap, keyBracket, meshSizesWeld, assessEnd, assessMid, bandCheck, judgeP4, GRADE } from '../js/tugas4.js';
import { filletCapacity } from '../js/calc.js';
import { bracketGroup } from '../js/kekuatan-las.js';

// Pembanding relatif murni
const near = (a, b, tol = 1e-6) => assert.ok(Math.abs(a - b) <= tol * Math.abs(b), `${a} != ${b} (toleransi relatif ${tol})`);

// Kunci kasus A: hitungan tangan independen (b=100, t=10, z=6, L=120, F=150 kN, S355)
{
  const k = keyLap({ b: 100, t: 10, z: 6, L: 120, F: 150 });
  const a = 6 / Math.SQRT2;
  const fvwd = 470 / (Math.sqrt(3) * 0.9 * 1.25);
  near(k.a, a, 1e-12); near(k.fvwd, fvwd, 1e-12);
  near(k.capKN, (2 * 120 * fvwd * a) / 1000, 1e-12);
  near(k.tauNom, 150000 / (2 * a * 120), 1e-12);
  near(k.vmNom, Math.sqrt(3) * k.tauNom, 1e-12);
  near(k.sigmaPlate, 150000 / (100 * 10), 1e-12); // 150 MPa
  // satu jawaban dari dua modul: kapasitas dua las sepanjang 120 mm sama dengan kalkulator las sudut
  near(k.capKN, filletCapacity({ z: 6, l: 120, n: 2, grade: GRADE }).totalKN, 1e-12);
  // pada beban = kapasitas, tegangan geser nominal di throat = fvw,d; von Mises = √3·fvw,d = fu/(βw·γM2)
  const kc = keyLap({ b: 100, t: 10, z: 6, L: 120, F: k.capKN });
  near(kc.tauNom, k.fvwd, 1e-12); near(kc.vmNom, 470 / (0.9 * 1.25), 1e-9);
}
// Kunci kasus B: sama dengan metode braket pada sudut sisi jauh dan sisi beban
{
  const kb = keyBracket({ P: 40e3, e: 150, l: 120, d: 80, z: 6 });
  near(kb.J, 672000, 1e-12); near(kb.fmax, 749.2, 1e-3); near(kb.zReq, 4.393, 1e-3); near(kb.util, 0.732, 2e-3);
  // sisi jauh: torsi mengurangi geser langsung → gaya lebih kecil; rasio dekat/jauh > 1
  const g = bracketGroup({ P: 40e3, e: 150, l: 120, d: 80 });
  const far = g.at(-40, 60);
  near(kb.fFar, Math.hypot(far.fx, far.fy), 1e-12);
  assert.ok(kb.fFar < kb.fmax && kb.ratioNearFar > 1);
  near(kb.ratioNearFar, kb.fmax / kb.fFar, 1e-12);
  // tanpa eksentrisitas kedua sisi sama
  const k0 = keyBracket({ P: 40e3, e: 0, l: 120, d: 80, z: 6 });
  near(k0.ratioNearFar, 1, 1e-12);
}

// Pembangkit soal: deterministik, bervariasi, wajar
{
  assert.deepEqual(generateP4('2301001'), generateP4(' 2301001 '));
  const seen = new Set();
  for (let i = 0; i < 300; i++) {
    const t = generateP4(String(2301000 + i));
    const { A, B } = t;
    assert.ok(A.L >= A.b, 'tiap las memanjang tidak kurang dari lebar pelat');
    assert.ok(A.key.util >= 0.45 && A.key.util <= 0.8, `util A ${A.key.util}`);
    assert.ok(A.key.sigmaPlate <= 0.6 * 355, 'pelat harus elastis dengan cadangan');
    assert.ok(A.F >= 20 && A.F % 5 === 0);
    assert.ok(B.key.util >= 0.45 && B.key.util <= 0.9, `util B ${B.key.util}`);
    assert.ok(B.key.ratioNearFar >= 1);
    assert.equal(t.sizesA.length, 4); assert.ok(t.sizesA.every((s, j) => j === 0 || s < t.sizesA[j - 1]));
    seen.add(JSON.stringify([A.b, A.t, A.z, A.L, A.F, B.P, B.e, B.l, B.d, B.z]));
  }
  assert.ok(seen.size > 150, `variasi terlalu sedikit: ${seen.size}`);
  assert.deepEqual(meshSizesWeld(6), [6, 3, 1.5, 0.75]);
}

// Penilaian pola: tengah las stabil, ujung las naik terus
{
  const stabil = [{ size: 6, value: 120 }, { size: 3, value: 128 }, { size: 1.5, value: 130 }, { size: 0.75, value: 130.5 }];
  const naik = [{ size: 6, value: 150 }, { size: 3, value: 210 }, { size: 1.5, value: 300 }, { size: 0.75, value: 430 }];
  assert.equal(assessMid(stabil).status, 'konvergen');
  assert.equal(assessEnd(naik).status, 'singular');
  assert.equal(assessEnd(stabil).status, 'konvergen'); // ujung las yang tidak singular (misalnya dibulatkan) terdeteksi
  assert.equal(assessMid(naik).status, 'singular');
  assert.equal(assessMid(stabil.slice(0, 2)).status, 'kurang');
}
// Rentang wajar
{
  assert.equal(bandCheck(100, 100).status, 'wajar');
  assert.equal(bandCheck(30, 100).status, 'rendah');
  assert.equal(bandCheck(200, 100).status, 'tinggi');
  assert.equal(bandCheck(NaN, 100).status, 'kosong');
  near(bandCheck(65, 100).ratio, 0.65, 1e-12);
}
// Umpan balik
{
  assert.equal(judgeP4(100, 100, 2, 'hand').status, 'ok');
  assert.match(judgeP4(100000, 100, 2, 'hand').msg, /1000 kali/);
  assert.match(judgeP4(200, 100, 2, 'hand').msg, /jumlah las/); // dua kali: lupa dua las
  assert.match(judgeP4(150, 100, 1, 'react').msg, /arah dan nilai beban/);
  assert.match(judgeP4(70, 100, 5, 'plate').msg, /komponen tegangan/);
  assert.equal(judgeP4(NaN, 100, 2, 'hand').status, 'kosong');
}
console.log('uji P4 lolos');
