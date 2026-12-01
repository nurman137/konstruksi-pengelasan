// Tugas P2: konvergensi mesh dan singularitas tegangan. Fungsi murni, tanpa DOM.
// Kasus A: pelat dengan lubang bulat di tengah, ditarik. Kunci: Kt dari korelasi Peterson (berdasarkan penampang bersih).
// Kasus B: balok sederhana dengan beban titik. Tegangan lentur di serat bawah tengah bentang konvergen ke M/W,
//          sedangkan tegangan von Mises di titik beban tidak konvergen (singularitas).
import { hashText, makeRng, normalizeNim, keyBeam, E_BAJA } from './tugas.js';

export const NU = 0.3;

/** Faktor konsentrasi tegangan pelat lebar hingga berlubang bulat, berdasarkan tegangan penampang bersih.
 *  Korelasi Peterson: Kt = 3,00 − 3,14(d/W) + 3,667(d/W)² − 1,527(d/W)³. Akurasi kira-kira 1–2% untuk d/W ≤ 0,6. */
export function ktHole(ratio) {
  return 3.0 - 3.14 * ratio + 3.667 * ratio ** 2 - 1.527 * ratio ** 3;
}

/** Kunci kasus A. W, d, t dalam mm; F dalam N. */
export function keyHole({ W, d, t, F }) {
  const ratio = d / W;
  const Kt = ktHole(ratio);
  const sigmaNet = F / ((W - d) * t);
  const sigmaGross = F / (W * t);
  const sigmaMax = Kt * sigmaNet;
  return { ratio, Kt, sigmaNet, sigmaGross, sigmaMax, KtGross: sigmaMax / sigmaGross };
}

const pick = (rng, arr) => arr[Math.floor(rng() * arr.length)];
const r2 = (x) => Math.round(x * 100) / 100;
const r1 = (x) => Math.round(x * 10) / 10;

/** Ukuran elemen yang disarankan, dari kasar ke halus. */
export const meshSizesHole = (d) => [d / 2, d / 4, d / 8, d / 16].map(r2);
export const meshSizesBeam = (h) => [h / 2, h / 4, h / 8, h / 16].map(r2);

export function generateP2(nimRaw) {
  const nim = normalizeNim(nimRaw);
  const rng = makeRng(hashText('P2|' + nim));
  let A = null;
  for (let i = 0; i < 300 && !A; i++) {
    const W = pick(rng, [60, 80, 100, 120]);
    const ratio = pick(rng, [0.2, 0.25, 0.3, 0.4, 0.5]);
    const d = Math.round(W * ratio);
    const t = pick(rng, [5, 6, 8, 10]);
    const L = W * pick(rng, [3, 4]);
    const sNet = pick(rng, [40, 50, 60, 70, 80, 90, 100]);
    const F = Math.round((sNet * (W - d) * t) / 100) * 100; // N, dibulatkan ke 100
    const key = keyHole({ W, d, t, F });
    if (key.sigmaMax >= 100 && key.sigmaMax <= 300 && F >= 1000) A = { W, d, t, L, F, key };
  }
  let B = null;
  for (let i = 0; i < 500 && !B; i++) {
    const L = pick(rng, [1500, 1750, 2000, 2250, 2500, 2750, 3000]);
    const b = pick(rng, [30, 40, 50, 60]);
    const h = pick(rng, [60, 80, 100, 120]);
    if (h <= b || L < 12 * h) continue;
    const P = pick(rng, [4, 5, 6, 8, 10, 12, 15, 20]) * 1000;
    const key = keyBeam({ kind: 'titik', L, b, h, load: P });
    if (key.sigma >= 20 && key.sigma <= 160 && key.delta >= 0.5 && key.delta <= L / 150) B = { L, b, h, P, key };
  }
  if (!A || !B) throw new Error('Gagal membangkitkan soal P2');
  return { nim, E: E_BAJA, nu: NU, A, B, sizesA: meshSizesHole(A.d), sizesB: meshSizesBeam(B.h) };
}

const parse = (v) => parseFloat(String(v ?? '').replace(',', '.'));

/** Baris deret mesh: [{size, value}] (teks atau angka) → baris valid urut kasar → halus. */
export function cleanSeries(rows) {
  return rows
    .map((r) => ({ size: parse(r.size), value: parse(r.value) }))
    .filter((r) => r.size > 0 && r.value > 0)
    .sort((a, b) => b.size - a.size);
}

/** Penilaian deret yang seharusnya konvergen ke nilai kunci. tolPct dan stablePct dalam persen. */
export function assessConvergent(rows, key, tolPct = 8, stablePct = 3) {
  const s = cleanSeries(rows).map((r) => ({ ...r, diff: ((r.value - key) / key) * 100 }));
  if (s.length < 3) return { status: 'kurang', n: s.length, rows: s };
  const last = s[s.length - 1];
  const prev = s[s.length - 2];
  const change = (Math.abs(last.value - prev.value) / last.value) * 100;
  const stable = change <= stablePct;
  const near = Math.abs(last.diff) <= tolPct;
  let status;
  if (stable && near) status = 'konvergen';
  else if (stable && !near) status = 'stabil-menyimpang';
  else if (!stable && near) status = 'dekat-belum-stabil';
  else status = 'belum';
  return { status, n: s.length, change, lastDiff: last.diff, rows: s };
}

/** Penilaian deret yang diduga singular: naik terus saat mesh dihaluskan tanpa menuju batas. */
export function assessSingular(rows, growthMin = 1.25, stepMin = 1.02) {
  const s = cleanSeries(rows);
  if (s.length < 3) return { status: 'kurang', n: s.length, rows: s };
  const ratios = [];
  for (let i = 1; i < s.length; i++) ratios.push(s[i].value / s[i - 1].value);
  const monotonic = ratios.every((q) => q >= stepMin);
  const total = s[s.length - 1].value / s[0].value;
  const lastChange = Math.abs(ratios[ratios.length - 1] - 1) * 100;
  let status;
  if (monotonic && total >= growthMin) status = 'singular';
  else if (lastChange <= 3) status = 'konvergen';
  else status = 'tidak-jelas';
  return { status, n: s.length, total, ratios, rows: s };
}

/** Umpan balik atas satu nilai terhadap kunci, khusus tugas P2. kind: 'hole-hand' | 'hole-hand-gross' | 'hole-fem' | 'beam-sigma' | 'beam-delta'. */
export function judgeP2(value, key, tolPct, kind) {
  if (!Number.isFinite(value) || value <= 0) return { status: 'kosong', msg: '' };
  const r = value / key;
  const diff = (r - 1) * 100;
  if (Math.abs(diff) <= tolPct) return { status: 'ok', diff, msg: 'Sesuai kunci.' };
  const near = (x, t) => Math.abs(Math.log10(x / t)) < 0.08;
  if (near(r, 1000) || near(r, 0.001)) return { status: 'salah', diff, msg: 'Selisih sekitar 1000 kali: kemungkinan satuan tertukar (mm dan m, atau N dan kN).' };
  if (near(r, 1e6) || near(r, 1e-6)) return { status: 'salah', diff, msg: 'Selisih sekitar sejuta kali: periksa pangkat satuan.' };
  const hi = r > 1;
  const msgs = {
    'hole-hand': 'Periksa rasio d/W, rumus Kt, dan σnet = F / ((W − d) · t). Pastikan memakai penampang bersih, bukan penampang utuh.',
    'hole-hand-gross': 'Kt penampang utuh = σmaks / (F / (W · t)). Di sini justru dipakai luas penampang utuh W · t, bukan luas bersih (W − d) · t. Ia selalu lebih besar dari Kt penampang bersih.',
    'hole-fem': hi
      ? 'Lebih tinggi dari kunci. Cek apakah angka dibaca di tepi lubang (bukan di dekat penjepit atau ujung beban), dan apakah tegangan yang dibaca von Mises atau σx di titik tepi lubang.'
      : 'Lebih rendah dari kunci. Mesh di tepi lubang kemungkinan masih kasar sehingga puncak tegangan teredam. Perhalus dengan Mesh Control pada muka lubang atau pakai elemen High quality.',
    'beam-sigma': hi
      ? 'Lebih besar dari kunci. Pastikan dibaca di serat bawah tengah bentang, jauh dari titik beban dan tumpuan.'
      : 'Lebih kecil dari kunci. Mesh mungkin terlalu kasar di serat bawah, atau titik baca bukan di tengah bentang.',
    'beam-delta': hi
      ? 'Lebih besar dari kunci. Cek E, dimensi penampang, dan apakah tumpuan terlalu lunak.'
      : 'Lebih kecil dari kunci. Cek E, dimensi, dan apakah tumpuan terlalu kaku.',
  };
  return { status: 'periksa', diff, msg: msgs[kind] };
}
