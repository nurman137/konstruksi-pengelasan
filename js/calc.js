// Fungsi hitung murni (tanpa DOM) agar mudah diuji dan dipakai ulang.
// Semua hasil untuk keperluan belajar, bukan alat desain.

/** Balok sederhana (sendi-rol) dengan satu beban titik P di jarak a dan beban merata w sepanjang bentang.
 *  L [m], P [kN], a [m], w [kN/m]. Hasil: reaksi [kN], V(x) [kN], M(x) [kNm]. */
export function beamAnalysis({ L, P, a, w }, n = 240) {
  const RA = (P * (L - a)) / L + (w * L) / 2;
  const RB = (P * a) / L + (w * L) / 2;
  const V = (x) => RA - w * x - (x > a ? P : 0);
  const M = (x) => RA * x - (w * x * x) / 2 - (x > a ? P * (x - a) : 0);

  const xs = [];
  // titik tambahan tepat di kiri dan kanan beban agar loncatan geser tergambar
  for (let i = 0; i <= n; i++) xs.push((L * i) / n);
  xs.push(a - 1e-9, a + 1e-9);
  xs.sort((p, q) => p - q);

  const pts = xs.map((x) => ({ x, V: V(x), M: M(x) }));
  let Mmax = pts[0];
  let Vmax = pts[0];
  for (const p of pts) {
    if (p.M > Mmax.M) Mmax = p;
    if (Math.abs(p.V) > Math.abs(Vmax.V)) Vmax = p;
  }
  return { RA, RB, pts, Mmax: Mmax.M, xMmax: Mmax.x, Vmax: Math.abs(Vmax.V) };
}

/** Data baja struktural (nilai tipikal EN 10025-2 dan EN 1993-1-8, tabel 4.1; cek edisi standar yang berlaku). */
export const STEELS = {
  S235: { fu: 360, bw: 0.8 },
  S275: { fu: 430, bw: 0.85 },
  S355: { fu: 470, bw: 0.9 },
};

/** Kapasitas las sudut, metode sederhana EN 1993-1-8 (4.5.3.3).
 *  z: leg [mm], l: panjang efektif tiap las [mm], n: jumlah las, grade: kunci STEELS, gammaM2. */
export function filletCapacity({ z, l, n, grade, gammaM2 = 1.25 }) {
  const { fu, bw } = STEELS[grade];
  const a = z / Math.SQRT2;
  const fvwd = fu / (Math.sqrt(3) * bw * gammaM2); // MPa = N/mm²
  const perMm = fvwd * a; // N/mm
  const totalKN = (perMm * l * n) / 1000;
  const aMin = 3; // mm, anjuran umum
  const lMin = Math.max(30, 6 * a); // mm
  return { fu, bw, gammaM2, a, fvwd, perMm, totalKN, lMin, aMin, okA: a >= aMin, okL: l >= lMin };
}
