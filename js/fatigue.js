// Fatigue las: parameter siklus beban, kurva S-N (pendekatan kelas detail FAT), aturan Miner. Fungsi murni, tanpa DOM.
// Bentuk kurva: N = 2·10⁶ · (FAT / Δσ)^m dengan m = 3 untuk tegangan normal pada las. FAT adalah rentang tegangan karakteristik pada 2·10⁶ siklus.
// Nilai FAT di sini hanya contoh dari literatur sekunder; edisi standar menentukan nilai yang berlaku.

export const N_REF = 2e6; // siklus acuan kelas FAT
export const M_NORMAL = 3; // kemiringan kurva S-N untuk tegangan normal pada sambungan las
export const N_KNEE = 1e7; // titik lutut (edisi IIW yang dirujuk modul ini)

/** Contoh kelas detail. Hanya yang terkonfirmasi dari sumber di pencarian; bukan tabel lengkap. */
export const FAT_PRESETS = [
  { id: 'ground', fat: 112, nama: 'Las tumpul digerinda rata', catatan: 'Nilai edisi IIW 2008. Edisi lebih baru melaporkan nilai lebih tinggi untuk detail ini.' },
  { id: 'good', fat: 90, nama: 'Las tumpul apa adanya, simpangan sambungan ≤ 0,05·t', catatan: 'Geometri las dan kesejajaran pelat dijaga ketat.' },
  { id: 'mis', fat: 80, nama: 'Las tumpul apa adanya, simpangan sambungan ≤ 0,15·t', catatan: 'Simpangan sambungan yang lebih longgar menurunkan kelas.' },
];

/** Parameter siklus dari tegangan maksimum dan minimum [MPa]. */
export function stressParams(max, min) {
  return { range: max - min, mean: (max + min) / 2, amp: (max - min) / 2, R: max === 0 ? NaN : min / max };
}

/** Jumlah siklus sampai gagal pada rentang tegangan Δσ [MPa], kelas FAT, kemiringan m (tanpa batas lelah). */
export function cyclesToFailure(FAT, range, m = M_NORMAL) {
  if (!(range > 0)) return Infinity;
  return N_REF * (FAT / range) ** m;
}

/** Rentang tegangan yang diizinkan untuk umur N siklus. */
export function allowableRange(FAT, N, m = M_NORMAL) {
  return FAT * (N_REF / N) ** (1 / m);
}

/** Batas lelah amplitudo konstan pada titik lutut. */
export const fatigueLimit = (FAT, m = M_NORMAL, knee = N_KNEE) => allowableRange(FAT, knee, m);

/** Kerusakan akumulatif Miner: D = Σ nᵢ/Nᵢ. blocks: [{range, n}]. */
export function miner(blocks, FAT, m = M_NORMAL) {
  const rows = blocks.map((b) => {
    const N = cyclesToFailure(FAT, b.range, m);
    return { ...b, N, D: Number.isFinite(N) ? b.n / N : 0 };
  });
  const D = rows.reduce((s, r) => s + r.D, 0);
  return { rows, D, repeats: D > 0 ? 1 / D : Infinity };
}

/** Rentang ekuivalen amplitudo konstan: Δσeq = (Σ nᵢ Δσᵢᵐ / Σ nᵢ)^(1/m). */
export function equivalentRange(blocks, m = M_NORMAL) {
  const n = blocks.reduce((s, b) => s + b.n, 0);
  const sum = blocks.reduce((s, b) => s + b.n * b.range ** m, 0);
  return (sum / n) ** (1 / m);
}

/** Kelas FAT tersusun dalam deret geometri dengan rasio 10^(1/20) ≈ 1,122. Kenaikan k kelas memperbesar kekuatan faktor 1,122^k dan umur faktor 1,122^(k·m). */
export const CLASS_RATIO = 10 ** (1 / 20);
export const classStrengthGain = (k) => CLASS_RATIO ** k;
export const classLifeGain = (k, m = M_NORMAL) => CLASS_RATIO ** (k * m);

/** Perbandingan umur dua kelas pada rentang tegangan yang sama. */
export const lifeRatio = (fatA, fatB, m = M_NORMAL) => (fatA / fatB) ** m;

/** Umur dalam tahun untuk N siklus dan siklus per hari. */
export const yearsFromCycles = (N, perDay) => N / (perDay * 365);
