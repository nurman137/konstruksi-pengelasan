// Jalankan: node tests/rangkuman.test.mjs
import assert from 'node:assert/strict';
import { generateRangkuman, judgeAnswer } from '../js/rangkuman.js';

const near = (a, b, tol = 1e-6) => assert.ok(Math.abs(a - b) <= tol * Math.abs(b), `${a} != ${b} (toleransi relatif ${tol})`);

// Penghitungan tangan independen dari soal yang dibangkitkan: parse angka dari teks soal bila perlu, atau ambil dari kunci
for (const set of ['uts', 'uas']) {
  const a = generateRangkuman('2301001', set); const b = generateRangkuman(' 2301001 ', set);
  assert.equal(a.items.length, 6); assert.deepEqual(a.items.map((x) => x.key), b.items.map((x) => x.key));
  for (const it of a.items) {
    assert.ok(it.key > 0 && Number.isFinite(it.key)); assert.ok(it.tol >= 0.5 && it.steps.length >= 1); assert.ok(it.text.length > 20);
    assert.ok(['ok'].includes(judgeAnswer(it.key, it.key, it.tol).status));
    assert.ok(judgeAnswer(it.key * (1 + (it.tol * 3) / 100), it.key, it.tol).status !== 'ok');
  }
  // NIM berbeda → set berbeda
  const c = generateRangkuman('2301002', set);
  assert.notDeepEqual(a.items.map((x) => x.text), c.items.map((x) => x.text));
}
// Kunci tertentu dihitung dari teks soal
{
  const u = generateRangkuman('2301001', 'uts').items;
  const m = Number(u[0].text.match(/tangki (\d+) kg/)[1]); near(u[0].key, (m * 9.80665) / 1000, 1e-12);
  const [, L, P] = u[1].text.match(/sepanjang (\d+) m dibebani titik (\d+) kN/); near(u[1].key, (P * L) / 4, 1e-12);
  const [, bb, hh, MM] = u[2].text.match(/(\d+) × (\d+) mm .* momen (\d+) kN·m/); near(u[2].key, (MM * 1e6) / ((bb * hh * hh) / 6), 1e-12);
  const z = Number(u[3].text.match(/leg z = (\d+) mm/)[1]); near(u[3].key, z / Math.sqrt(2), 1e-12);
  const [, z2, l2] = u[4].text.match(/leg (\d+) mm dan panjang efektif (\d+) mm/); near(u[4].key, (2 * (470 / (Math.sqrt(3) * 0.9 * 1.25)) * (z2 / Math.sqrt(2)) * l2) / 1000, 1e-12);
  { const [W, t, d, F] = u[5].text.match(/lebar (\d+) mm, tebal (\d+) mm, lubang diameter (\d+) mm, ditarik (\d+) kN/).slice(1).map(Number); const r = d / W; const Kt = 3 - 3.14 * r + 3.667 * r * r - 1.527 * r ** 3; near(u[5].key, (Kt * F * 1000) / ((W - d) * t), 1e-12); }
  const s = generateRangkuman('2301001', 'uas').items;
  near(s[0].key, Math.sqrt(1.5), 1e-12);
  const [, FAT, rg] = s[1].text.match(/FAT (\d+) dibebani rentang tegangan konstan (\d+) MPa/); near(s[1].key, 2e6 * (FAT / rg) ** 3, 1e-12);
  const [, a4, s4] = s[3].text.match(/sedalam (\d+) mm pada pelat bertegangan (\d+) MPa/); near(s[3].key, 1.12 * s4 * Math.sqrt((Math.PI * a4) / 1000), 1e-12);
  const [, Di, P5, S5, E5] = s[4].text.match(/Di = (\d+) mm, tekanan (\d+(?:,\d+)?) MPa, S = (\d+) MPa, E = (\d+(?:,\d+)?)/).map((v) => Number(String(v).replace(',', '.')));
  near(s[4].key, (P5 * (Di / 2)) / (S5 * E5 - 0.6 * P5), 1e-12);
  const [, W6, b6, y6] = s[5].text.match(/lebar (\d+) mm dengan zona tarik sisa selebar (\d+) mm bertegangan (\d+) MPa/);
  near(s[5].key, (y6 * b6) / (W6 - b6), 1e-12);
}
// Variasi antar NIM
{
  const seen = new Set();
  for (let i = 0; i < 60; i++) seen.add(generateRangkuman(String(2025000000 + i * 7919), 'uas').items.map((x) => x.key.toFixed(3)).join('|'));
  assert.ok(seen.size > 50);
}
// Penilaian
assert.equal(judgeAnswer(100, 100, 1).status, 'ok'); assert.equal(judgeAnswer(NaN, 100, 1).status, 'kosong'); assert.equal(judgeAnswer(100000, 100, 1).status, 'salah'); assert.equal(judgeAnswer(120, 100, 1).status, 'periksa');
console.log('uji rangkuman lolos');
