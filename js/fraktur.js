// Fraktur: kurva transisi Charpy (model), faktor intensitas tegangan, retak kritis, perambatan retak lelah (hukum Paris),
// dan diagram penilaian kegagalan (FAD) opsi 1. Fungsi murni, tanpa DOM. Hanya untuk belajar.
// Satuan: tegangan MPa, panjang retak mm, K dalam MPa√m, suhu °C, energi Joule.

/** Konversi: 1 MPa√m = √1000 N/mm^(3/2) ≈ 31,623 N/mm^(3/2). */
export const K_TO_NMM = Math.sqrt(1000);

/** Faktor intensitas tegangan K = Y·σ·√(π·a), a dalam mm → hasil MPa√m. */
export const stressIntensity = (sigma, a, Y = 1) => Y * sigma * Math.sqrt((Math.PI * a) / 1000);

/** Panjang retak kritis [mm] untuk ketangguhan Kmat [MPa√m]: a_c = (1/π)(Kmat/(Y·σ))². */
export const criticalFlaw = (sigma, Kmat, Y = 1) => (1 / Math.PI) * (Kmat / (Y * sigma)) ** 2 * 1000;

/* ---------- Kurva transisi Charpy (model tanh, ilustrasi) ---------- */
export const CHARPY_SHELF = { Eu: 200, El: 5, C: 25 }; // energi dataran atas dan bawah [J], lebar transisi [°C]

/** Energi pada suhu T untuk kurva dengan titik tengah T0. */
export function charpyEnergy(T, T0, { Eu, El, C } = CHARPY_SHELF) {
  return (Eu + El) / 2 + ((Eu - El) / 2) * Math.tanh((T - T0) / C);
}

/** Titik tengah T0 agar kurva melewati energi Ereq tepat pada suhu uji Ttest. */
export function t0FromRequirement(Ereq, Ttest, { Eu, El, C } = CHARPY_SHELF) {
  const x = (Ereq - (Eu + El) / 2) / ((Eu - El) / 2);
  return Ttest - C * Math.atanh(x);
}

/** Kualitas baja struktural menurut EN 10025-2: energi minimum dan suhu uji. J = 27 J, K = 40 J; JR = +20, J0 = 0, J2 = −20 °C. */
export const CHARPY_GRADES = {
  JR: { nama: 'S355JR', E: 27, T: 20 },
  J0: { nama: 'S355J0', E: 27, T: 0 },
  J2: { nama: 'S355J2', E: 27, T: -20 },
  K2: { nama: 'S355K2', E: 40, T: -20 },
};

/* ---------- Perambatan retak lelah (Paris) ---------- */
/** Konstanta hukum Paris disederhanakan untuk baja di udara (satuan N dan mm): da/dN = C·ΔK^m, ΔK dalam N/mm^(3/2). */
export const PARIS_STEEL = { C: 5.21e-13, m: 3 };

/** Jumlah siklus dari a0 ke af [mm] pada rentang tegangan dSigma [MPa], bentuk tertutup untuk m ≠ 2. */
export function parisCycles({ a0, af, dSigma, Y = 1, C = PARIS_STEEL.C, m = PARIS_STEEL.m }) {
  if (!(af > a0)) return 0;
  const k = C * (Y * dSigma * Math.sqrt(Math.PI)) ** m;
  const p = 1 - m / 2;
  return (af ** p - a0 ** p) / (p * k);
}

/** Integrasi numerik hukum Paris (untuk pembuktian dan grafik): daftar titik {a, N}. */
export function parisCurve({ a0, af, dSigma, Y = 1, C = PARIS_STEEL.C, m = PARIS_STEEL.m }, steps = 200) {
  const pts = [{ a: a0, N: 0 }];
  let N = 0;
  let a = a0;
  const da = (af - a0) / steps;
  for (let i = 0; i < steps; i++) {
    const am = a + da / 2;
    const dK = Y * dSigma * Math.sqrt(Math.PI * am);
    N += da / (C * dK ** m);
    a += da;
    pts.push({ a, N });
  }
  return pts;
}

/* ---------- Diagram penilaian kegagalan, opsi 1 (BS 7910 / R6) ---------- */
/** Batas Lr maksimum: (σy + σu) / (2σy). */
export const lrMax = (sigY, sigU) => (sigY + sigU) / (2 * sigY);

/** Kurva FAD opsi 1: f(Lr) = (1 + 0,5·Lr²)^(−1/2) · [0,3 + 0,7·exp(−μ·Lr⁶)], μ = min(0,001·E/σy, 0,6). */
export function fadCurve(Lr, E, sigY) {
  const mu = Math.min((0.001 * E) / sigY, 0.6);
  return (1 / Math.sqrt(1 + 0.5 * Lr * Lr)) * (0.3 + 0.7 * Math.exp(-mu * Lr ** 6));
}

/** Penilaian satu cacat. Lr disederhanakan = σ/σy (tegangan primer merata, tanpa koreksi ligamen). */
export function assessFlaw({ sigma, a, Y = 1, Kmat, sigY, sigU, E = 210000 }) {
  const K = stressIntensity(sigma, a, Y);
  const Kr = K / Kmat;
  const Lr = sigma / sigY;
  const LrM = lrMax(sigY, sigU);
  const f = fadCurve(Math.min(Lr, LrM), E, sigY);
  const outside = Lr > LrM || Kr > f;
  const margin = Lr > LrM ? 0 : f / Math.max(Kr, 1e-12); // faktor beban kira-kira sampai menyentuh kurva (pada Lr tetap)
  return { K, Kr, Lr, LrM, f, safe: !outside, margin };
}
