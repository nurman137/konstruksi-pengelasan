// Tugas P5: konsentrasi tegangan dan umur fatigue pelat berlubang. Fungsi murni, tanpa DOM.
// Kasus: pelat berlubang bulat ditarik-tekan sinusoidal R = −1 (amplitudo F, tegangan rata-rata nol).
// Umur dari kurva S-N bahan model Basquin S = S1000·(N/1000)^b, dibandingkan dengan detail las tumpul apa adanya (kelas FAT 90, contoh) pada beban nominal yang sama.
import { hashText, makeRng, normalizeNim } from './tugas.js';
import { ktHole, keyHole, cleanSeries } from './tugas2.js';
import { cyclesToFailure } from './fatigue.js';

export const FAT_WELD = 90; // contoh: las tumpul apa adanya, perlu tinjauan dosen
export const FACTOR_BAND = 3; // pita faktor 3 pada umur (umur sangat sensitif terhadap tegangan)

/** Kurva S-N bahan dari dua titik: S1000 (N = 10³) dan S1e6 (N = 10⁶). Mengembalikan eksponen Basquin b (negatif). */
export const basquinB = (S1000, S1e6) => Math.log10(S1e6 / S1000) / 3;

/** Umur [siklus] pada amplitudo tegangan S, dan balikannya. */
export const lifeFromAmp = (S, { S1000, b }) => 1000 * (S / S1000) ** (1 / b);
export const ampFromLife = (N, { S1000, b }) => S1000 * (N / 1000) ** b;

/** Kunci kasus: amplitudo tegangan bersih, Kt, tegangan lokal, umur hitungan tangan, dan perbandingan dengan las. */
export function keyFatigue({ W, d, t, F, S1000, S1e6 }) {
  const b = basquinB(S1000, S1e6);
  const mat = { S1000, b };
  const h = keyHole({ W, d, t, F });
  const sigLocal = h.sigmaMax; // amplitudo tegangan lokal di tepi lubang
  const N = lifeFromAmp(sigLocal, mat);
  const sigGross = h.sigmaGross; // tegangan nominal pelat utuh, dipakai untuk las tumpul tanpa lubang pada beban sama
  const Nweld = cyclesToFailure(FAT_WELD, 2 * sigGross); // las tumpul: rentang = 2 × amplitudo
  return { b, mat, ...h, sigLocal, N, sigGross, Nweld, ratioHoleWeld: N / Nweld, exponent: 1 / Math.abs(b) };
}

const pick = (rng, a) => a[Math.floor(rng() * a.length)];

export function generateP5(nimRaw) {
  const nim = normalizeNim(nimRaw);
  const rng = makeRng(hashText('P5|' + nim));
  for (let i = 0; i < 500; i++) {
    const W = pick(rng, [60, 80, 100, 120]);
    const d = Math.round(W * pick(rng, [0.2, 0.25, 0.3, 0.4, 0.5]));
    const t = pick(rng, [5, 6, 8, 10]);
    const sNet = pick(rng, [30, 35, 40, 45, 50, 55, 60, 65, 70]);
    const F = Math.round((sNet * (W - d) * t) / 100) * 100;
    const Su = pick(rng, [420, 450, 480, 520, 560, 600]);
    const S1000 = Math.round(0.9 * Su);
    const S1e6 = Math.round(pick(rng, [0.38, 0.42, 0.46]) * Su);
    const key = keyFatigue({ W, d, t, F, S1000, S1e6 });
    if (F >= 1000 && key.N >= 5e4 && key.N <= 2e6 && key.Nweld >= 1e4 && key.Nweld <= 1e8 && key.sigLocal < S1000 && key.ratioHoleWeld >= 0.1 && key.ratioHoleWeld <= 10) {
      return { nim, W, d, t, L: W * 3, F, Su, S1000, S1e6, key, sizes: [d / 2, d / 4, d / 8, d / 16].map((x) => Math.round(x * 100) / 100) };
    }
  }
  throw new Error('Gagal membangkitkan soal P5');
}

/** Umpan balik umur terhadap kunci: lolos bila rasio dalam pita faktor (1/f sampai f). */
export function judgeLife(value, key, factor = FACTOR_BAND) {
  const j = judgeLifeRaw(value, key, factor);
  return { ...j, diff: Number.isFinite(value) && value > 0 ? (value / key - 1) * 100 : undefined };
}
function judgeLifeRaw(value, key, factor) {
  if (!Number.isFinite(value) || value <= 0) return { status: 'kosong', msg: '' };
  const r = value / key;
  const diffLog = Math.log10(r);
  if (r <= factor && r >= 1 / factor) return { status: 'ok', ratio: r, msg: `Dalam pita faktor ${factor}.` };
  const near = (x, t) => Math.abs(Math.log10(x / t)) < 0.08;
  if (near(r, 1000) || near(r, 0.001)) return { status: 'salah', ratio: r, msg: 'Selisih sekitar 1000 kali: periksa satuan atau pangkat sepuluh.' };
  if (r > factor) return { status: 'periksa', ratio: r, msg: 'Umur terlalu panjang. Tegangan lokal yang dipakai kemungkinan terlalu rendah (mesh kasar di tepi lubang) atau yang dibaca bukan amplitudo di tepi lubang. Karena umur ∝ tegangan dengan pangkat sekitar 9, selisih tegangan kecil sudah mengubah umur banyak.' };
  return { status: 'periksa', ratio: r, msg: 'Umur terlalu pendek. Cek apakah rentang (2 × amplitudo) tertukar dengan amplitudo, atau tegangan lokal dibaca di titik yang singular.' };
}

/** Pola deret mesh untuk σ tepi lubang: harus menuju stabil (selisih ≤ stablePct antara dua mesh terhalus). */
export function lifeSensitivity(stressRatio, exponent) {
  return stressRatio ** -exponent; // rasio umur akibat rasio tegangan
}
export { ktHole, cleanSeries };
