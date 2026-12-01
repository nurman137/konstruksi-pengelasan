// Pelatih aljabar rumus teknik. Fungsi murni; acak lewat rng yang diberikan agar bisa diuji.

const pick = (rng, arr) => arr[Math.floor(rng() * arr.length)];
const SQRT2 = Math.SQRT2;

/** Setiap rumus: variabel (simbol, satuan), pembangkit nilai konsisten, dan langkah aljabar tiap target. */
export const FORMULAS = {
  sigma: {
    name: 'Tegangan: σ = F / A',
    expr: 'σ = F / A',
    vars: { sigma: { sym: 'σ', unit: 'MPa' }, F: { sym: 'F', unit: 'N' }, A: { sym: 'A', unit: 'mm²' } },
    gen(rng) {
      const A = pick(rng, [100, 200, 250, 400, 500, 800]);
      const sigma = pick(rng, [20, 40, 60, 80, 100, 120, 150]);
      return { sigma, A, F: sigma * A };
    },
    solve: { sigma: (v) => v.F / v.A, F: (v) => v.sigma * v.A, A: (v) => v.F / v.sigma },
    steps: {
      sigma: ['Rumus sudah dalam bentuk σ = F / A. Tinggal masukkan angka.'],
      F: ['σ = F / A', 'Kalikan kedua sisi dengan A: σ · A = F', 'Jadi F = σ · A'],
      A: ['σ = F / A', 'Kalikan kedua sisi dengan A: σ · A = F', 'Bagi kedua sisi dengan σ: A = F / σ'],
    },
    units: { sigma: 'N / mm² = MPa', F: 'MPa × mm² = (N/mm²) × mm² = N', A: 'N / MPa = N / (N/mm²) = mm²' },
  },
  momen: {
    name: 'Momen: M = F · d',
    expr: 'M = F · d',
    vars: { M: { sym: 'M', unit: 'N·mm' }, F: { sym: 'F', unit: 'N' }, d: { sym: 'd', unit: 'mm' } },
    gen(rng) {
      const F = pick(rng, [500, 1000, 2000, 2500, 5000]);
      const d = pick(rng, [200, 400, 500, 800, 1000]);
      return { F, d, M: F * d };
    },
    solve: { M: (v) => v.F * v.d, F: (v) => v.M / v.d, d: (v) => v.M / v.F },
    steps: {
      M: ['Rumus sudah dalam bentuk M = F · d. Tinggal masukkan angka.'],
      F: ['M = F · d', 'Bagi kedua sisi dengan d: M / d = F', 'Jadi F = M / d'],
      d: ['M = F · d', 'Bagi kedua sisi dengan F: M / F = d', 'Jadi d = M / F'],
    },
    units: { M: 'N × mm = N·mm', F: 'N·mm / mm = N', d: 'N·mm / N = mm' },
  },
  lentur: {
    name: 'Tegangan lentur: σ = M / W',
    expr: 'σ = M / W',
    vars: { sigma: { sym: 'σ', unit: 'MPa' }, M: { sym: 'M', unit: 'N·mm' }, W: { sym: 'W', unit: 'mm³' } },
    gen(rng) {
      const W = pick(rng, [20000, 40000, 50000, 80000, 100000]);
      const sigma = pick(rng, [40, 60, 80, 100, 120, 150]);
      return { sigma, W, M: sigma * W };
    },
    solve: { sigma: (v) => v.M / v.W, M: (v) => v.sigma * v.W, W: (v) => v.M / v.sigma },
    steps: {
      sigma: ['Rumus sudah dalam bentuk σ = M / W. Tinggal masukkan angka.'],
      M: ['σ = M / W', 'Kalikan kedua sisi dengan W: σ · W = M', 'Jadi M = σ · W'],
      W: ['σ = M / W', 'Kalikan kedua sisi dengan W: σ · W = M', 'Bagi kedua sisi dengan σ: W = M / σ'],
    },
    units: { sigma: 'N·mm / mm³ = N/mm² = MPa', M: 'MPa × mm³ = N·mm', W: 'N·mm / MPa = N·mm / (N/mm²) = mm³' },
  },
  throat: {
    name: 'Throat las sudut: a = z / √2',
    expr: 'a = z / √2',
    vars: { a: { sym: 'a', unit: 'mm' }, z: { sym: 'z', unit: 'mm' } },
    gen(rng) {
      const z = pick(rng, [3, 4, 5, 6, 8, 10, 12]);
      return { z, a: Math.round((z / SQRT2) * 100) / 100 };
    },
    solve: { a: (v) => v.z / SQRT2, z: (v) => v.a * SQRT2 },
    steps: {
      a: ['Rumus sudah dalam bentuk a = z / √2. Tinggal masukkan angka (√2 ≈ 1,414).'],
      z: ['a = z / √2', 'Kalikan kedua sisi dengan √2: a · √2 = z', 'Jadi z = a · √2'],
    },
    units: { a: 'mm / (tanpa satuan) = mm', z: 'mm × (tanpa satuan) = mm' },
  },
  kapasitas: {
    name: 'Kapasitas las: F = fvw · a · l',
    expr: 'F = fvw · a · l',
    vars: { F: { sym: 'F', unit: 'N' }, fvw: { sym: 'fvw', unit: 'MPa' }, a: { sym: 'a', unit: 'mm' }, l: { sym: 'l', unit: 'mm' } },
    gen(rng) {
      const fvw = pick(rng, [200, 240]);
      const a = pick(rng, [3, 4, 5, 6]);
      const l = pick(rng, [50, 100, 150, 200]);
      return { fvw, a, l, F: fvw * a * l };
    },
    solve: { F: (v) => v.fvw * v.a * v.l, fvw: (v) => v.F / (v.a * v.l), a: (v) => v.F / (v.fvw * v.l), l: (v) => v.F / (v.fvw * v.a) },
    steps: {
      F: ['Rumus sudah dalam bentuk F = fvw · a · l. Tinggal masukkan angka.'],
      fvw: ['F = fvw · a · l', 'Bagi kedua sisi dengan (a · l): F / (a · l) = fvw', 'Jadi fvw = F / (a · l)'],
      a: ['F = fvw · a · l', 'Bagi kedua sisi dengan (fvw · l): F / (fvw · l) = a', 'Jadi a = F / (fvw · l)'],
      l: ['F = fvw · a · l', 'Bagi kedua sisi dengan (fvw · a): F / (fvw · a) = l', 'Jadi l = F / (fvw · a)'],
    },
    units: { F: 'MPa × mm × mm = (N/mm²) × mm² = N', fvw: 'N / (mm × mm) = N/mm² = MPa', a: 'N / (MPa × mm) = N / (N/mm² × mm) = mm', l: 'N / (MPa × mm) = mm' },
  },
};

/** Buat satu soal: nilai semua variabel, target yang dicari, dan jawaban. */
export function makeProblem(formulaId, target, rng = Math.random) {
  const f = FORMULAS[formulaId];
  const values = f.gen(rng);
  const answer = f.solve[target](values);
  const given = { ...values };
  delete given[target];
  return { formulaId, target, given, answer };
}

/** Periksa jawaban dengan toleransi relatif (default 1%). */
export function checkAnswer(problem, value, tol = 0.01) {
  if (!Number.isFinite(value)) return { ok: false, reason: 'kosong' };
  const rel = Math.abs(value - problem.answer) / Math.abs(problem.answer);
  return { ok: rel <= tol, rel };
}

/** Faktor perubahan hasil jika dimensi dikalikan faktor tertentu (penampang persegi panjang). */
export function scaleFactors({ fL, fb, fh }) {
  return {
    W: fb * fh ** 2, // W = b·h²/6
    I: fb * fh ** 3, // I = b·h³/12
    sigma: 1 / (fb * fh ** 2), // σ = M/W, M tetap
    delta: fL ** 3 / (fb * fh ** 3), // δ ∝ L³ / I, beban tetap
  };
}
