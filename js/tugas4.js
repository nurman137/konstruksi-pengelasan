// Tugas P4: kekuatan las, hitungan tangan dibanding FEM. Fungsi murni, tanpa DOM.
// Kasus A: sambungan tumpang pelat tarik dengan dua las sudut memanjang.
// Kasus B: braket dengan dua las vertikal dan beban eksentris.
// Kunci eksak: hitungan tangan dan statika (reaksi, tegangan pelat jauh dari las). Perilaku tegangan di las dinilai menurut pola
// (stabil di tengah las, tidak konvergen di ujung atau kaki las), bukan menurut satu angka, karena bergantung pada cara memodelkan las.
import { hashText, makeRng, normalizeNim, E_BAJA } from './tugas.js';
import { lapJoint, bracketGroup, requiredThroatFromForce } from './kekuatan-las.js';
import { weldDesignStrength } from './tegangan.js';
import { STEELS } from './calc.js';
import { FY } from './sambungan.js';
import { assessSingular } from './tugas2.js';

export const GRADE = 'S355';

const pick = (rng, arr) => arr[Math.floor(rng() * arr.length)];

/** Kunci kasus A. b, t, z, L [mm] (L panjang tiap las), F [kN]. */
export function keyLap({ b, t, z, L, F }) {
  const r = lapJoint({ grade: GRADE, b, t, z, F });
  const capKN = (2 * L * r.perMm) / 1000;
  const tauNom = (F * 1000) / (2 * r.a * L);
  return {
    a: r.a, fvwd: r.fvwd, perMm: r.perMm, capKN, util: F / capKN,
    tauNom, vmNom: Math.sqrt(3) * tauNom, // geser murni di throat: von Mises = √3·τ
    sigmaPlate: (F * 1000) / (b * t), plateKN: r.plateKN,
  };
}

/** Kunci kasus B. P [N], e, l, d, z [mm]. */
export function keyBracket({ P, e, l, d, z }) {
  const g = bracketGroup({ P, e, l, d });
  const fvwd = weldDesignStrength(GRADE);
  const a = z / Math.SQRT2;
  const far = g.at(-d / 2, l / 2); // sudut las di sisi seberang beban
  const fFar = Math.hypot(far.fx, far.fy);
  const aReq = requiredThroatFromForce(g.fmax, GRADE);
  return { J: g.J, direct: g.direct, fmax: g.fmax, fFar, ratioNearFar: g.fmax / fFar, aReq, zReq: aReq * Math.SQRT2, cap: fvwd * a, util: g.fmax / (fvwd * a), fvwd };
}

/** Ukuran elemen yang disarankan di sekitar las, dari kasar ke halus. */
export const meshSizesWeld = (z) => [z, z / 2, z / 4, z / 8].map((x) => Math.round(x * 100) / 100);

export function generateP4(nimRaw) {
  const nim = normalizeNim(nimRaw);
  const rng = makeRng(hashText('P4|' + nim));
  let A = null;
  for (let i = 0; i < 500 && !A; i++) {
    const b = pick(rng, [60, 80, 100, 120]);
    const t = pick(rng, [8, 10, 12]);
    const z = pick(rng, [5, 6, 8]);
    const L = pick(rng, [80, 100, 120, 140, 160]);
    if (L < b) continue; // aturan praktis: tiap las memanjang tidak kurang dari lebar pelat
    const cap = (2 * L * lapJoint({ grade: GRADE, b, t, z, F: 1 }).perMm) / 1000;
    const F = Math.round((cap * pick(rng, [0.5, 0.6, 0.7])) / 5) * 5;
    if (F < 20) continue;
    const key = keyLap({ b, t, z, L, F });
    // las menentukan, dan pelat tetap elastis dengan cadangan
    if (key.util >= 0.45 && key.util <= 0.8 && key.sigmaPlate <= 0.6 * FY[GRADE]) A = { b, t, z, L, F, key };
  }
  let B = null;
  for (let i = 0; i < 500 && !B; i++) {
    const P = pick(rng, [10, 15, 20, 25, 30, 40, 50]) * 1000;
    const e = pick(rng, [100, 125, 150, 200, 250]);
    const l = pick(rng, [100, 120, 140, 160, 200]);
    const d = pick(rng, [60, 80, 100, 120]);
    const z = pick(rng, [4, 5, 6, 8, 10]);
    const key = keyBracket({ P, e, l, d, z });
    if (key.util >= 0.45 && key.util <= 0.9) B = { P, e, l, d, z, key };
  }
  if (!A || !B) throw new Error('Gagal membangkitkan soal P4');
  return { nim, E: E_BAJA, nu: 0.3, fu: STEELS[GRADE].fu, bw: STEELS[GRADE].bw, gammaM2: 1.25, A, B, sizesA: meshSizesWeld(A.z), sizesB: meshSizesWeld(B.z) };
}

/** Penilaian deret tegangan di tengah las: diharapkan stabil (konvergen). Memakai assessSingular tanpa kunci. */
export const assessMid = (rows) => assessSingular(rows);
/** Penilaian deret tegangan di ujung atau kaki las: diharapkan terus naik (singular). */
export const assessEnd = (rows) => assessSingular(rows);

/** Apakah rasio nilai FEM terhadap nilai nominal masuk rentang wajar [lo, hi]? */
export function bandCheck(value, nominal, lo = 0.4, hi = 1.3) {
  if (!Number.isFinite(value) || value <= 0) return { status: 'kosong', ratio: null };
  const ratio = value / nominal;
  return { status: ratio >= lo && ratio <= hi ? 'wajar' : ratio < lo ? 'rendah' : 'tinggi', ratio };
}

/** Umpan balik atas nilai terhadap kunci eksak. kind: 'hand' | 'react' | 'plate'. */
export function judgeP4(value, key, tolPct, kind) {
  if (!Number.isFinite(value) || value <= 0) return { status: 'kosong', msg: '' };
  const r = value / key;
  const diff = (r - 1) * 100;
  if (Math.abs(diff) <= tolPct) return { status: 'ok', diff, msg: 'Sesuai kunci.' };
  const near = (x, t) => Math.abs(Math.log10(x / t)) < 0.08;
  if (near(r, 1000) || near(r, 0.001)) return { status: 'salah', diff, msg: 'Selisih sekitar 1000 kali: kemungkinan satuan tertukar (N dan kN, atau mm dan m).' };
  if (near(r, 2) || near(r, 0.5)) {
    return { status: 'periksa', diff, msg: kind === 'hand' ? 'Selisih sekitar dua kali: cek apakah dua las sudah dihitung (jumlah las) dan apakah throat memakai z/√2.' : 'Selisih sekitar dua kali: cek apakah beban dipasang pada satu atau dua sisi dan apakah model setengah (simetri).' };
  }
  const msgs = {
    hand: 'Periksa urutan langkah: throat a = z/√2, kapasitas per mm = fvw,d·a, lalu kalikan panjang dan jumlah las. Pastikan satuan N, mm, MPa.',
    react: r > 1 ? 'Reaksi lebih besar dari beban: cek arah dan nilai beban yang dipasang di model.' : 'Reaksi lebih kecil dari beban: cek apakah semua tumpuan dihitung, dan satuan beban.',
    plate: r > 1 ? 'Tegangan pelat lebih besar dari F/(b·t): cek lokasi pembacaan, yang harus jauh dari las dan dari tepi pelat.' : 'Tegangan pelat lebih kecil dari F/(b·t): cek lokasi pembacaan, atau komponen tegangan (harus arah tarik, σ sejajar beban).',
  };
  return { status: 'periksa', diff, msg: msgs[kind] };
}
