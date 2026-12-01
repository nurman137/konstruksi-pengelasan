// Jalankan: node tests/laporan.test.mjs
import assert from 'node:assert/strict';
import { wordCount, meshTable, convergence, missingItems, parseNum } from '../js/laporan.js';

const near = (a, b, tol = 1e-6) => assert.ok(Math.abs(a - b) <= tol * Math.max(1, Math.abs(b)), `${a} != ${b}`);
const key = { delta: 1.2308, sigma: 60.76 };

// Hitungan kata
assert.equal(wordCount('  satu dua   tiga '), 3);
assert.equal(wordCount(''), 0);
assert.equal(wordCount(null), 0);
assert.equal(parseNum('1,5'), 1.5);

// Tabel mesh: diurutkan dari kasar ke halus, baris kosong dibuang, selisih terhadap kunci
{
  const rows = [
    { size: '5', delta: '1,22', sigma: '60' },
    { size: '20', delta: '1,10', sigma: '' },
    { size: '', delta: '', sigma: '' },
    { size: '10', delta: '1,19', sigma: '58' },
  ];
  const t = meshTable(rows, key);
  assert.deepEqual(t.map((r) => r.size), [20, 10, 5]);
  near(t[0].dDelta, ((1.1 - 1.2308) / 1.2308) * 100, 1e-9);
  assert.equal(t[0].dSigma, null);
  near(t[2].dSigma, ((60 - 60.76) / 60.76) * 100, 1e-9);
  // baris tanpa ukuran elemen tidak dihitung
  assert.equal(meshTable([{ size: '0', delta: '1' }], key).length, 0);
}
// Konvergensi
{
  const t3 = meshTable([{ size: 20, delta: 1.1 }, { size: 10, delta: 1.19 }, { size: 5, delta: 1.22 }], key);
  const c3 = convergence(t3, 2);
  assert.equal(c3.status, 'belum'); near(c3.change, (0.03 / 1.22) * 100, 1e-9);
  const t4 = meshTable([{ size: 20, delta: 1.1 }, { size: 10, delta: 1.19 }, { size: 5, delta: 1.22 }, { size: 2.5, delta: 1.225 }], key);
  assert.equal(convergence(t4, 2).status, 'konvergen');
  assert.equal(convergence(meshTable([{ size: 10, delta: 1.1 }], key)).status, 'kurang');
}
// Kelengkapan
{
  const req = [
    { name: 'nama', label: 'Nama' },
    { name: 'langkah', label: 'Langkah hitung', minWords: 5 },
    { name: 'v', label: 'Nilai', number: true },
    { name: 'ok', label: 'Pernyataan', checkbox: true },
  ];
  assert.deepEqual(missingItems({}, req).length, 4);
  assert.deepEqual(missingItems({ nama: 'Budi', langkah: 'a b c d e', v: '2,5', ok: true }, req), []);
  assert.match(missingItems({ nama: 'x', langkah: 'a b', v: '1', ok: true }, req)[0], /min\. 5 kata/);
}
console.log('uji laporan lolos');
