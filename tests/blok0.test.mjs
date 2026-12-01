// Jalankan: node tests/blok0.test.mjs
import assert from 'node:assert/strict';
import { rect, hollowRect, iSection, bendingStress } from '../js/section.js';
import { components, resultant, seesaw, balanceDistance } from '../js/gaya.js';
import { FORMULAS, makeProblem, checkAnswer, scaleFactors } from '../js/aljabar.js';
import { makeRng } from '../js/tugas.js';

const near = (a, b, tol = 1e-6) => assert.ok(Math.abs(a - b) <= tol * Math.max(1, Math.abs(b)), `${a} != ${b}`);

// Penampang persegi panjang 50×100 (cocok dengan tugas P1)
{
  const r = rect({ b: 50, h: 100 });
  near(r.A, 5000); near(r.I, 4166666.6667, 1e-6); near(r.W, 83333.3333, 1e-6);
}
// Tabung persegi: dinding t → I luar dikurangi I dalam
{
  const r = hollowRect({ b: 100, h: 100, t: 10 });
  near(r.I, (100 ** 4 - 80 ** 4) / 12); near(r.A, 10000 - 6400);
  assert.throws(() => hollowRect({ b: 20, h: 20, t: 10 }));
}
// Profil I: jika badan selebar sayap, sama dengan persegi panjang
{
  const i = iSection({ bf: 50, tf: 10, h: 100, tw: 50 });
  const r = rect({ b: 50, h: 100 });
  near(i.I, r.I); near(i.A, r.A);
  // contoh nyata: sayap 100×10, tinggi 200, badan 8
  const p = iSection({ bf: 100, tf: 10, h: 200, tw: 8 });
  near(p.I, (100 * 200 ** 3 - 92 * 180 ** 3) / 12); near(p.A, 2000 + 180 * 8);
}
// Tegangan: 12,5 kN·m pada W = 83.333 mm³ → 150 MPa
near(bendingStress(12.5, (50 * 100 ** 2) / 6), 150, 1e-6);

// Gaya: komponen dan resultan
{
  const c = components(100, 30);
  near(c.x, 86.6025, 1e-5); near(c.y, 50, 1e-9);
  const r = resultant([{ F: 30, deg: 0 }, { F: 40, deg: 90 }]);
  near(r.R, 50); near(r.deg, 53.1301, 1e-5);
  const z = resultant([{ F: 10, deg: 0 }, { F: 10, deg: 180 }]);
  assert.ok(z.R < 1e-9); // dua gaya berlawanan saling meniadakan
  near(resultant([{ F: 5, deg: 270 }]).deg, 270);
}
// Momen dan jungkat-jungkit
{
  const s = seesaw({ F1: 100, d1: 2, F2: 50, d2: 4 });
  near(s.net, 0); near(s.reaction, 150);
  near(balanceDistance({ F1: 100, d1: 2, F2: 50 }), 4);
  assert.ok(seesaw({ F1: 100, d1: 2, F2: 50, d2: 5 }).net > 0); // sisi kanan lebih berat
}
// Pelatih aljabar: untuk setiap rumus dan target, jawaban cocok dengan menyelesaikan ulang dari nilai lain
{
  const rng = makeRng(12345);
  for (const [id, f] of Object.entries(FORMULAS)) {
    for (const target of Object.keys(f.vars)) {
      for (let i = 0; i < 40; i++) {
        const p = makeProblem(id, target, rng);
        assert.ok(Number.isFinite(p.answer) && p.answer > 0, `${id}.${target}`);
        assert.ok(!(target in p.given));
        assert.ok(checkAnswer(p, p.answer).ok);
        assert.ok(!checkAnswer(p, p.answer * 1.5).ok);
        assert.ok(f.steps[target].length >= 1 && f.units[target]);
      }
    }
  }
  assert.equal(checkAnswer({ answer: 10 }, NaN).ok, false);
}
// Sifat tiap rumus: nilai yang dibangkitkan konsisten satu sama lain
{
  const rng = makeRng(7);
  const s = FORMULAS.sigma.gen(rng); near(s.sigma * s.A, s.F);
  const k = FORMULAS.kapasitas.gen(rng); near(k.fvw * k.a * k.l, k.F);
  const t = FORMULAS.throat.gen(rng); near(t.a, t.z / Math.SQRT2, 0.01);
}
// Faktor proporsionalitas: tinggi dua kali → W empat kali, lendutan 1/8
{
  const f = scaleFactors({ fL: 1, fb: 1, fh: 2 });
  near(f.W, 4); near(f.I, 8); near(f.sigma, 0.25); near(f.delta, 0.125);
  near(scaleFactors({ fL: 2, fb: 1, fh: 1 }).delta, 8);
  near(scaleFactors({ fL: 1, fb: 2, fh: 1 }).W, 2);
}
console.log('uji blok 0 lolos');
