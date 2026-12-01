// Jalankan: node tests/kekuatan-las.test.mjs
import assert from 'node:assert/strict';
import { directionalStrength, directionalGain, directionalGainClosed, lapJoint, bracketGroup, requiredThroatFromForce } from '../js/kekuatan-las.js';
import { weldDesignStrength } from '../js/tegangan.js';
import { filletCapacity, STEELS } from '../js/calc.js';

// Pembanding relatif murni
const near = (a, b, tol = 1e-6) => assert.ok(Math.abs(a - b) <= tol * Math.abs(b), `${a} != ${b} (toleransi relatif ${tol})`);

for (const grade of Object.keys(STEELS)) {
  const { fu, bw } = STEELS[grade];
  // φ = 0 (las memanjang): metode arah sama dengan metode sederhana
  near(directionalStrength(grade, 0).cap, weldDesignStrength(grade), 1e-12);
  // φ = 90° (las melintang): fu / (√2·βw·γM2); lebih kuat √1,5 ≈ 1,2247 kali metode sederhana
  near(directionalStrength(grade, 90).cap, fu / (Math.SQRT2 * bw * 1.25), 1e-12);
  near(directionalGain(grade, 90), Math.sqrt(1.5), 1e-12);
  // bentuk tertutup cocok di seluruh sudut, dan syarat gabungan selalu yang menentukan (σ⊥ tidak pernah menentukan untuk baja struktural ini)
  let prev = 0;
  for (let phi = 0; phi <= 90; phi += 5) {
    const r = directionalStrength(grade, phi);
    near(directionalGain(grade, phi), directionalGainClosed(phi), 1e-12);
    assert.equal(r.governs, 'gabungan', `${grade} φ=${phi}`);
    assert.ok(r.cap >= prev - 1e-9, 'kuat harus naik dari memanjang ke melintang');
    prev = r.cap;
  }
}
// Hitungan tangan S355: fvw,d sederhana = 241,2 MPa; melintang = 470 / (√2 · 0,9 · 1,25) = 295,4 MPa
near(directionalStrength('S355', 0).cap, 241.2, 1e-3);
near(directionalStrength('S355', 90).cap, 295.4, 1e-3);

// Metode sederhana sama dengan kalkulator las sudut
{
  const r = lapJoint({ grade: 'S355', b: 100, t: 10, z: 6, F: 100 });
  const cap = filletCapacity({ z: 6, l: 1000, n: 1, grade: 'S355' });
  near(r.perMm * 1000 / 1000, cap.totalKN, 1e-9); // N/mm × 1000 mm / 1000 = kN per 1000 mm
  near(r.Lreq, 100000 / r.perMm, 1e-12);
  near(r.plateKN, 100 * 10 * 355 / 1000, 1e-12);
  // las total sepanjang Lreq tepat memikul F
  near(r.perMm * r.Lreq, 100000, 1e-12);
}

// Kelompok las pada braket: dua jalan ke jawaban yang sama
{
  const P = 40e3; const e = 150; const l = 120; const d = 80;
  const g = bracketGroup({ P, e, l, d });
  near(g.J, l ** 3 / 6 + l * d * d / 2, 1e-12);
  // integrasi numerik gaya per panjang pada kedua garis las
  let Fx = 0; let Fy = 0; let Mz = 0; let Jnum = 0;
  const n = 20000; const dl = l / n;
  for (const x of [-d / 2, d / 2]) {
    for (let i = 0; i < n; i++) {
      const y = -l / 2 + (i + 0.5) * dl;
      const f = g.at(x, y);
      Fx += f.fx * dl; Fy += f.fy * dl; Mz += (x * f.fy - y * f.fx) * dl;
      Jnum += (x * x + y * y) * dl;
    }
  }
  near(Jnum, g.J, 1e-6); // J dari integral ∫ r² dl
  assert.ok(Math.abs(Fx) < 1e-3, `ΣFx = ${Fx}`);
  near(Fy, -P, 1e-6); // jumlah gaya las melawan P
  near(Mz, -P * e, 1e-6); // momen gaya las melawan momen P·e terhadap titik berat
  // gaya maksimum di sudut sisi beban dan lebih besar daripada di sudut sisi seberang
  const opp = g.at(-d / 2, l / 2);
  assert.ok(g.fmax > Math.hypot(opp.fx, opp.fy));
  near(g.fmax, Math.hypot((P * e / g.J) * l / 2, P / (2 * l) + (P * e / g.J) * d / 2), 1e-12);
  // tanpa eksentrisitas, hanya geser langsung
  const g0 = bracketGroup({ P, e: 0, l, d });
  near(g0.fmax, P / (2 * l), 1e-12);
  // eksentrisitas lebih besar → gaya las lebih besar
  assert.ok(bracketGroup({ P, e: 300, l, d }).fmax > g.fmax);
  // throat yang diperlukan, dicek balik dengan kapasitas dari modul kalkulator las
  const a = requiredThroatFromForce(g.fmax, 'S355');
  const cap = filletCapacity({ z: a * Math.SQRT2, l: 1, n: 1, grade: 'S355' }); // 1 mm panjang
  near(cap.totalKN * 1000, g.fmax, 1e-9);
}
console.log('uji kekuatan las lolos');
