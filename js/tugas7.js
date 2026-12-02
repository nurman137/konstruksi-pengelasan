// Tugas P7: proyek terpadu bejana tekan las. Fungsi murni, tanpa DOM.
// Mengikat modul bejana (tebal, efisiensi sambungan), fatigue (kelas FAT, siklus tekanan), fraktur (cacat kritis), dan tegangan sisa.
// Satuan: tekanan dan tegangan MPa, panjang mm, K dalam MPa√m.
import { hashText, makeRng, normalizeNim } from './tugas.js';
import { designVessel } from './bejana.js';
import { cyclesToFailure } from './fatigue.js';
import { stressIntensity, criticalFlaw } from './fraktur.js';

export const FAT_VESSEL = 90; // contoh: las tumpul memanjang apa adanya
export const Y_FLAW = 1.12; // retak permukaan tepi, contoh
export const SIG_Y = 355; // luluh baja contoh, MPa

const pick = (rng, a) => a[Math.floor(rng() * a.length)];

/** Kunci proyek. P, S, σy dalam MPa; Di, c, a dalam mm; E tanpa satuan; nDay siklus tekanan per hari (0 → P); lifeReq tahun. */
export function keyVessel({ P, Di, S, E, c, a, Kmat, nDay, FAT = FAT_VESSEL }) {
  const d = designVessel({ P, Di, S, E, c });
  const plate = d.shellPlate;
  const tnet = plate - c;
  const R = Di / 2 + c;
  const sigma = (P * (R + tnet / 2)) / tnet; // tegangan keliling membran pada jari-jari rata-rata, kondisi berkorosi
  const N = cyclesToFailure(FAT, sigma); // siklus 0 → P, Δσ = σ
  const years = N / (nDay * 365);
  const Kapp = stressIntensity(sigma, a, Y_FLAW);
  const aC = criticalFlaw(sigma, Kmat, Y_FLAW);
  const sigTot = sigma + SIG_Y; // tegangan sisa tarik setinggi luluh ditambahkan secara konservatif
  const KappRes = stressIntensity(sigTot, a, Y_FLAW);
  const aCres = criticalFlaw(sigTot, Kmat, Y_FLAW);
  const d1 = designVessel({ P, Di, S, E: 1.0, c });
  return {
    tReq: d.cyl.t, tNominal: d.shellNominal, plate, tnet, sigma, utilization: sigma / S,
    N, years, Kapp, aC, sigTot, KappRes, aCres,
    marginRes: aCres / a, passRes: aCres > a,
    plateFull: d1.shellPlate, saving: E < 1 ? 1 - d1.shellPlate / plate : 0,
  };
}

export function generateP7(nimRaw) {
  const nim = normalizeNim(nimRaw);
  const rng = makeRng(hashText('P7|' + nim));
  for (let i = 0; i < 800; i++) {
    const P = pick(rng, [1.0, 1.2, 1.6, 2.0, 2.5]);
    const Di = pick(rng, [800, 1000, 1200, 1500]);
    const S = pick(rng, [120, 138, 150]);
    const E = pick(rng, [1.0, 0.85, 0.7]);
    const c = pick(rng, [1.5, 3]);
    const a = pick(rng, [2, 3, 4, 5]);
    const Kmat = pick(rng, [60, 80, 100, 120]);
    const nDay = pick(rng, [20, 50, 100, 200]);
    const lifeReq = pick(rng, [20, 25, 30]);
    const key = keyVessel({ P, Di, S, E, c, a, Kmat, nDay });
    if (key.plate && key.plate <= 40 && key.years >= 5 && key.years <= 80 && key.aCres > 0.5 && key.aC > a) {
      return { nim, P, Di, S, E, c, a, Kmat, nDay, lifeReq, key, passFatigue: key.years >= lifeReq };
    }
  }
  throw new Error('Gagal membangkitkan soal P7');
}

/** Umpan balik hitungan: toleransi relatif dalam persen. */
export function judgeP7(value, key, tolPct) {
  if (!Number.isFinite(value) || value <= 0) return { status: 'kosong', msg: '' };
  const r = value / key; const diff = (r - 1) * 100;
  if (Math.abs(diff) <= tolPct) return { status: 'ok', diff, msg: '' };
  const near = (x, t) => Math.abs(Math.log10(x / t)) < 0.08;
  if (near(r, 1000) || near(r, 0.001)) return { status: 'salah', diff, msg: 'Selisih sekitar 1000 kali: periksa satuan (m dan mm, MPa√m dan N/mm^1,5).' };
  return { status: 'periksa', diff, msg: r > 1 ? 'Lebih besar dari kunci. Cek rumus dan masukan yang dipakai.' : 'Lebih kecil dari kunci. Cek rumus dan masukan yang dipakai.' };
}
