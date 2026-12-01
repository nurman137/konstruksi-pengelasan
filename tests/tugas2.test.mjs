// Jalankan: node tests/tugas2.test.mjs
import assert from 'node:assert/strict';
import { ktHole, keyHole, generateP2, assessConvergent, assessSingular, cleanSeries, judgeP2, meshSizesHole, meshSizesBeam } from '../js/tugas2.js';

// Pembanding relatif murni (tanpa lantai absolut)
const near = (a, b, tol = 1e-6) => assert.ok(Math.abs(a - b) <= tol * Math.abs(b), `${a} != ${b} (toleransi relatif ${tol})`);

// Kt: batas lubang kecil = 3; nilai grafik Peterson yang dikenal (d/W = 0,2 ≈ 2,5; 0,5 ≈ 2,16)
near(ktHole(0), 3, 1e-12);
near(ktHole(0.2), 2.5065, 1e-3);
near(ktHole(0.5), 2.1559, 1e-3);
assert.ok(ktHole(0.3) < ktHole(0.2) && ktHole(0.5) < ktHole(0.3), 'Kt (penampang bersih) harus turun terhadap d/W');

// Kunci: σnet, σmax = Kt·σnet, dan Kt berdasar penampang utuh = σmax/σgross
{
  const k = keyHole({ W: 100, d: 30, t: 8, F: 20000 });
  near(k.ratio, 0.3); near(k.sigmaNet, 20000 / (70 * 8)); near(k.sigmaGross, 20000 / (100 * 8));
  near(k.sigmaMax, ktHole(0.3) * k.sigmaNet); near(k.KtGross, k.sigmaMax / k.sigmaGross);
  assert.ok(k.KtGross > k.Kt, 'Kt penampang utuh lebih besar dari Kt penampang bersih');
}

// Pembangkit soal: deterministik, bervariasi, dan wajar
{
  assert.deepEqual(generateP2('2301001'), generateP2(' 2301001 '));
  const seen = new Set();
  for (let i = 0; i < 300; i++) {
    const t = generateP2(String(2301000 + i));
    const { A, B } = t;
    assert.ok(Number.isInteger(A.d) && A.d > 0 && A.d / A.W <= 0.5 && A.d / A.W >= 0.2, 'rasio d/W di luar rentang korelasi');
    assert.ok(A.key.sigmaMax >= 100 && A.key.sigmaMax <= 300, 'σmax di luar rentang elastis wajar');
    assert.ok(A.L >= 3 * A.W, 'pelat harus cukup panjang (jauh dari penjepit)');
    assert.ok(B.key.sigma >= 20 && B.key.sigma <= 160 && B.L >= 12 * B.h);
    assert.equal(t.sizesA.length, 4); assert.equal(t.sizesB.length, 4);
    assert.ok(t.sizesA.every((s, j) => j === 0 || s < t.sizesA[j - 1]), 'ukuran mesh harus mengecil');
    seen.add(JSON.stringify([A.W, A.d, A.t, A.F, B.L, B.b, B.h, B.P]));
  }
  assert.ok(seen.size > 150, `variasi terlalu sedikit: ${seen.size}`);
  assert.deepEqual(meshSizesHole(24), [12, 6, 3, 1.5]);
  assert.deepEqual(meshSizesBeam(100), [50, 25, 12.5, 6.25]);
}

// Penilaian deret konvergen
{
  const key = 200;
  const baik = [{ size: 12, value: 150 }, { size: 6, value: 180 }, { size: 3, value: 195 }, { size: 1.5, value: 198 }];
  const a = assessConvergent(baik, key);
  assert.equal(a.status, 'konvergen'); assert.ok(Math.abs(a.lastDiff) <= 8);
  // urutan masukan tidak penting (diurutkan kasar → halus)
  assert.equal(assessConvergent([...baik].reverse(), key).status, 'konvergen');
  // stabil tetapi jauh dari kunci → kemungkinan kesalahan model, bukan mesh
  const jauh = [{ size: 12, value: 120 }, { size: 6, value: 128 }, { size: 3, value: 130 }, { size: 1.5, value: 130.5 }];
  assert.equal(assessConvergent(jauh, key).status, 'stabil-menyimpang');
  // masih berubah banyak
  const belum = [{ size: 12, value: 100 }, { size: 6, value: 140 }, { size: 3, value: 170 }];
  assert.equal(assessConvergent(belum, key).status, 'belum');
  assert.equal(assessConvergent(baik.slice(0, 2), key).status, 'kurang');
  // teks angka berkoma diterima; baris kosong dibuang
  assert.equal(cleanSeries([{ size: '6,5', value: '180' }, { size: '', value: '100' }, { size: '3', value: '' }]).length, 1);
}
// Penilaian deret singular
{
  const singular = [{ size: 24, value: 200 }, { size: 12, value: 260 }, { size: 6, value: 340 }, { size: 3, value: 450 }];
  const a = assessSingular(singular);
  assert.equal(a.status, 'singular'); assert.ok(a.total > 2);
  const konv = [{ size: 24, value: 60 }, { size: 12, value: 61.5 }, { size: 6, value: 62.0 }, { size: 3, value: 62.1 }];
  assert.equal(assessSingular(konv).status, 'konvergen');
  assert.equal(assessSingular(singular.slice(0, 2)).status, 'kurang');
  assert.equal(assessSingular([{ size: 24, value: 100 }, { size: 12, value: 80 }, { size: 6, value: 120 }]).status, 'tidak-jelas');
}
// Umpan balik
{
  assert.equal(judgeP2(100, 100, 8, 'hole-fem').status, 'ok');
  assert.equal(judgeP2(107, 100, 8, 'hole-fem').status, 'ok');
  assert.match(judgeP2(60, 100, 8, 'hole-fem').msg, /Mesh Control/);
  assert.match(judgeP2(150, 100, 8, 'hole-fem').msg, /tepi lubang/);
  assert.match(judgeP2(100000, 100, 8, 'hole-fem').msg, /1000 kali/);
  assert.match(judgeP2(150, 100, 3, 'hole-hand').msg, /penampang bersih/);
  // petunjuk Kt penampang utuh tidak boleh menyuruh memakai luas bersih
  assert.match(judgeP2(150, 100, 3, 'hole-hand-gross').msg, /penampang utuh/);
  assert.doesNotMatch(judgeP2(150, 100, 3, 'hole-hand-gross').msg, /Pastikan memakai penampang bersih/);
  assert.match(judgeP2(150, 100, 5, 'beam-sigma').msg, /tengah bentang/);
  assert.equal(judgeP2(NaN, 100, 5, 'beam-delta').status, 'kosong');
}
console.log('uji P2 lolos');
