// Tugas P6: fatigue sambungan las tumpul pelat ditarik, tiga blok beban per tahun. Fungsi murni, tanpa DOM.
// Kunci eksak: Δσ tiap blok, N dari kelas FAT (contoh), kerusakan Miner, umur tahun, Δσeq, dan keuntungan perbaikan k kelas.
// FEM hanya memverifikasi tegangan NOMINAL jauh dari las (konvergen). Tegangan di ujung las tidak boleh dipakai pada kurva kelas FAT (singular).
import { hashText, makeRng, normalizeNim } from './tugas.js';
import { FAT_PRESETS, cyclesToFailure, miner, equivalentRange, classLifeGain } from './fatigue.js';
import { assessSingular, cleanSeries } from './tugas2.js';

const pick = (rng, a) => a[Math.floor(rng() * a.length)];

/** Kunci. blocks: [{Fmax, Fmin, n}] (N, siklus per tahun); W, t [mm]; FAT; k kelas perbaikan. */
export function keyFatigueJoint({ W, t, blocks, FAT, k }) {
  const A = W * t;
  const rows = blocks.map((b) => {
    const smax = b.Fmax / A; const smin = b.Fmin / A;
    return { ...b, smax, smin, range: smax - smin };
  });
  const m = miner(rows.map((r) => ({ range: r.range, n: r.n })), FAT);
  const out = rows.map((r, i) => ({ ...r, N: m.rows[i].N, D: m.rows[i].D }));
  const D = m.D;
  const gain = classLifeGain(k);
  const big = out.reduce((a, b) => (b.range > a.range ? b : a));
  return { A, rows: out, D, years: 1 / D, deq: equivalentRange(rows.map((r) => ({ range: r.range, n: r.n }))), gain, yearsImproved: gain / D, Dimproved: D / gain, big, FATimproved: FAT * 1.1220184543 ** k };
}

export function generateP6(nimRaw) {
  const nim = normalizeNim(nimRaw);
  const rng = makeRng(hashText('P6|' + nim));
  for (let i = 0; i < 800; i++) {
    const W = pick(rng, [100, 120, 150, 200]);
    const t = pick(rng, [10, 12, 16, 20]);
    const pre = pick(rng, FAT_PRESETS);
    const ranges = [pick(rng, [100, 110, 120, 130]), pick(rng, [70, 80, 90]), pick(rng, [40, 50, 60])];
    const blocks = ranges.map((rg) => {
      const R = pick(rng, [0, 0.1, 0.2, 0.3]); // Fmin/Fmax
      const smax = rg / (1 - R);
      const Fmax = Math.round((smax * W * t) / 100) * 100;
      return { Fmax, Fmin: Math.round(R * Fmax / 100) * 100, n: 0 };
    });
    const key0 = keyFatigueJoint({ W, t, blocks: blocks.map((b) => ({ ...b, n: 1 })), FAT: pre.fat, k: 2 });
    // n tiap blok: pecahan kerusakan tahunan 0,01–0,06, dibulatkan ke ribuan
    blocks.forEach((b, j) => { b.n = Math.max(1000, Math.round((key0.rows[j].N * pick(rng, [0.01, 0.02, 0.03, 0.05])) / 1000) * 1000); });
    const k = pick(rng, [2, 4]);
    const key = keyFatigueJoint({ W, t, blocks, FAT: pre.fat, k });
    if (key.years >= 6 && key.years <= 40 && key.rows.every((r) => r.range > 0 && r.N <= 5e7 && r.smax < 355)) {
      return { nim, W, t, L: W * 3, blocks, FAT: pre.fat, preset: pre, k, key, sizes: [t / 2, t / 4, t / 8, t / 16].map((x) => Math.round(x * 100) / 100) };
    }
  }
  throw new Error('Gagal membangkitkan soal P6');
}

/** Umpan balik hitungan terhadap kunci, toleransi relatif dalam persen. */
export function judgeP6(value, key, tolPct) {
  if (!Number.isFinite(value) || value <= 0) return { status: 'kosong', msg: '' };
  const r = value / key; const diff = (r - 1) * 100;
  if (Math.abs(diff) <= tolPct) return { status: 'ok', diff, msg: '' };
  const near = (x, t) => Math.abs(Math.log10(x / t)) < 0.08;
  if (near(r, 1000) || near(r, 0.001)) return { status: 'salah', diff, msg: 'Selisih sekitar 1000 kali: periksa satuan (N dan kN) atau pangkat sepuluh.' };
  if (near(r, 8) || near(r, 1 / 8)) return { status: 'periksa', diff, msg: 'Selisih sekitar 8 kali: kemungkinan Δσ tertukar dengan σmaks atau amplitudo (faktor 2, pangkat 3).' };
  return { status: 'periksa', diff, msg: r > 1 ? 'Lebih besar dari kunci. Cek rumus dan Δσ yang dipakai.' : 'Lebih kecil dari kunci. Cek rumus dan Δσ yang dipakai.' };
}

export { assessSingular, cleanSeries };
