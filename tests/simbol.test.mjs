// Jalankan: node tests/simbol.test.mjs
import assert from 'node:assert/strict';
import { defaultSpec, labelsFor, describe, validate, makeQuiz, convertSpec, throatFromLeg, legFromThroat, awsPitchFromGap, isoGapFromPitch, SIDES, TYPES } from '../js/simbol.js';
import { makeRng } from '../js/tugas.js';

const near = (a, b, tol = 1e-9) => assert.ok(Math.abs(a - b) <= tol * Math.abs(b), `${a} != ${b}`);
const spec = (o) => ({ ...defaultSpec(), ...o });

// Konversi throat dan leg: a = z/√2
near(throatFromLeg(7), 4.9497474683, 1e-9);
near(legFromThroat(5), 7.0710678119, 1e-9);
near(legFromThroat(throatFromLeg(10)), 10);
// Pitch AWS (pusat ke pusat) dan celah ISO: p = l + e
assert.equal(awsPitchFromGap(50, 100), 150);
assert.equal(isoGapFromPitch(50, 150), 100);

// Teks pada simbol
assert.deepEqual(labelsFor(spec({ std: 'ISO', sizeKind: 'a', size: 5 })), { left: 'a5', right: '' });
assert.deepEqual(labelsFor(spec({ std: 'ISO', sizeKind: 'z', size: 7 })), { left: 'z7', right: '' });
assert.deepEqual(labelsFor(spec({ std: 'ISO', size: 5, length: 80, n: 3, spacing: 90 })), { left: 'z5', right: '3×80 (90)' });
assert.deepEqual(labelsFor(spec({ std: 'ISO', size: 6, length: 100, n: 1 })), { left: 'z6', right: '100' });
assert.deepEqual(labelsFor(spec({ std: 'AWS', size: 6, length: 50, spacing: 150 })), { left: '6', right: '50-150' });
assert.deepEqual(labelsFor(spec({ std: 'AWS', size: 6 })), { left: '6', right: '' });
assert.deepEqual(labelsFor(spec({ std: 'ISO', type: 'V', size: 8 })), { left: 's8', right: '' });

// Validasi
assert.deepEqual(validate(spec({})), []);
assert.ok(validate(spec({ size: 0 })).length > 0); // las sudut tanpa ukuran
assert.ok(validate(spec({ std: 'AWS', length: 50, spacing: 40 })).some((e) => /pusat ke pusat/.test(e)));
assert.ok(validate(spec({ std: 'ISO', length: 50, n: 3, spacing: 0 })).some((e) => /jarak \(e\)/.test(e)));
assert.deepEqual(validate(spec({ std: 'AWS', length: 50, spacing: 150 })), []);
assert.ok(validate(spec({ length: 0, n: 3 })).length > 0);

// Pembacaan
{
  const iso = describe(spec({ std: 'ISO', side: 'other', sizeKind: 'a', size: 5, allAround: true, field: true, process: '135' })).join(' ');
  assert.match(iso, /garis putus-putus: las di sisi lain/);
  assert.match(iso, /throat a = 5/); assert.match(iso, /z ≈ 7,07/);
  assert.match(iso, /keliling/); assert.match(iso, /site/); assert.match(iso, /135/);
  const aws = describe(spec({ std: 'AWS', side: 'arrow', size: 6, length: 50, spacing: 150 })).join(' ');
  assert.match(aws, /di bawah garis referensi: las di sisi panah/);
  assert.match(aws, /pitch 150 mm pusat ke pusat/); assert.match(aws, /Celah antar segmen = 100/);
  const isoInt = describe(spec({ std: 'ISO', size: 5, length: 80, n: 3, spacing: 90 })).join(' ');
  assert.match(isoInt, /3 segmen/); assert.match(isoInt, /Pitch pusat ke pusat = 170/);
  assert.match(describe(spec({ std: 'ISO', side: 'both' })).join(' '), /kedua sisi/);
  assert.match(describe(spec({ type: 'V', size: 0 })).join(' '), /penetrasi penuh/);
  assert.match(describe(spec({})).join(' '), /menerus/);
}

// Soal: untuk banyak benih, jawaban benar tepat satu, pilihan unik, dan jawaban sesuai spesifikasi
for (let seed = 1; seed <= 400; seed++) {
  const rng = makeRng(seed);
  const { spec: s, questions } = makeQuiz(rng);
  assert.ok(questions.length >= 3 && questions.length <= 4);
  for (const q of questions) {
    assert.equal(new Set(q.options).size, q.options.length, `pilihan tidak unik (benih ${seed})`);
    assert.equal(q.options.length, 3);
    assert.ok(q.answer >= 0 && q.answer < 3, `jawaban hilang dari pilihan (benih ${seed}): ${q.q}`);
    assert.ok(q.why.length > 10);
  }
  assert.equal(questions[0].options[questions[0].answer], SIDES[s.side]);
  assert.equal(questions[1].options[questions[1].answer], TYPES[s.type].name);
  assert.equal(questions.length === 4, s.type === 'fillet');
  assert.deepEqual(validate({ ...s, sizeKind: s.sizeKind }).filter((e) => !/Las sudut perlu ukuran/.test(e)), [], `spesifikasi acak tidak sah (benih ${seed})`);
}
// Konversi antar standar
{
  const a = convertSpec(spec({ std: 'ISO', sizeKind: 'a', size: 5, length: 50, n: 3, spacing: 100 }));
  assert.equal(a.std, 'AWS'); near(a.size, 7.07, 1e-4); assert.equal(a.spacing, 150); // pitch = 50 + 100
  assert.deepEqual(labelsFor(a), { left: '7.07', right: '50-150' });
  const z = convertSpec(spec({ std: 'ISO', sizeKind: 'z', size: 6 }));
  assert.equal(z.size, 6); assert.equal(z.spacing, 0);
  const b = convertSpec(spec({ std: 'AWS', size: 6, length: 50, spacing: 150 }));
  assert.equal(b.std, 'ISO'); assert.equal(b.spacing, 100); assert.equal(b.sizeKind, 'z'); // celah = 150 − 50
  assert.deepEqual(validate(b), []);
  // pulang-pergi: ISO (z, putus-putus) → AWS → ISO mengembalikan celah semula
  const iso = spec({ std: 'ISO', sizeKind: 'z', size: 5, length: 80, n: 2, spacing: 90 });
  assert.equal(convertSpec(convertSpec(iso)).spacing, 90);
  // hasil konversi selalu sah
  for (const o of [{ std: 'ISO', size: 4, length: 75, n: 3, spacing: 50 }, { std: 'AWS', size: 8, length: 100, spacing: 175 }]) assert.deepEqual(validate(convertSpec(spec(o))), []);
}
console.log('uji simbol las lolos');
