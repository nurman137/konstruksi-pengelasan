// Latihan rangkuman UTS (pekan 1–7) dan UAS (pekan 8–14): enam soal hitung per set, dibangkitkan dari NIM. Fungsi murni, tanpa DOM.
// Tiap soal: teks, satuan, kunci, toleransi relatif (%), dan langkah pembahasan. Memakai fungsi modul yang sudah diuji.
import { hashText, makeRng, normalizeNim } from './tugas.js';
import { weldDesignStrength } from './tegangan.js';
import { ktHole } from './tugas2.js';
import { directionalGainClosed } from './kekuatan-las.js';
import { cyclesToFailure, miner } from './fatigue.js';
import { stressIntensity } from './fraktur.js';
import { asmeCylinder } from './bejana.js';
import { residualBalance } from './tegangan-sisa.js';

const pick = (rng, a) => a[Math.floor(rng() * a.length)];
const f = (x, d = 2) => String(Math.round(x * 10 ** d) / 10 ** d).replace('.', ',');

export function generateRangkuman(nimRaw, set) {
  const nim = normalizeNim(nimRaw);
  const rng = makeRng(hashText(`RK|${set}|${nim}`));
  const items = [];
  if (set === 'uts') {
    // 1. Satuan: massa → gaya
    { const m = pick(rng, [800, 1200, 2500, 4000]);
      items.push({ topik: 'Satuan', pekan: '1', text: `Beban sebuah tangki ${m} kg. Berapa gaya beratnya dalam kN? (g = 9,80665 m/s²)`, unit: 'kN', key: (m * 9.80665) / 1000, tol: 0.5,
        steps: [`F = m·g = ${m} · 9,80665 = ${f(m * 9.80665, 0)} N`, `Dibagi 1000 → ${f((m * 9.80665) / 1000, 2)} kN`] }); }
    // 2. Momen maksimum balok sederhana beban titik tengah
    { const L = pick(rng, [2, 3, 4, 5]); const P = pick(rng, [8, 10, 12, 20]);
      items.push({ topik: 'Balok', pekan: '3', text: `Balok di atas dua tumpuan sepanjang ${L} m dibebani titik ${P} kN di tengah. Berapa momen lentur maksimum?`, unit: 'kN·m', key: (P * L) / 4, tol: 0.5,
        steps: [`M maks = P·L/4 = ${P}·${L}/4 = ${f((P * L) / 4, 2)} kN·m`] }); }
    // 3. Tegangan lentur persegi panjang
    { const b = pick(rng, [40, 50, 60]); const h = pick(rng, [80, 100, 120]); const M = pick(rng, [6, 8, 10, 15]);
      const W = (b * h * h) / 6; const s = (M * 1e6) / W;
      items.push({ topik: 'Tegangan lentur', pekan: '4–5', text: `Penampang persegi panjang ${b} × ${h} mm (lebar × tinggi) menahan momen ${M} kN·m. Berapa tegangan lentur maksimum?`, unit: 'MPa', key: s, tol: 1,
        steps: [`W = b·h²/6 = ${b}·${h}²/6 = ${f(W, 0)} mm³`, `M = ${M} kN·m = ${M * 1e6} N·mm`, `σ = M/W = ${M * 1e6}/${f(W, 0)} = ${f(s, 1)} MPa`] }); }
    // 4. Throat las sudut
    { const z = pick(rng, [4, 5, 6, 8, 10]);
      items.push({ topik: 'Las sudut', pekan: '7', text: `Las sudut sama kaki dengan leg z = ${z} mm. Berapa tebal throat a?`, unit: 'mm', key: z / Math.SQRT2, tol: 0.5,
        steps: [`a = z/√2 = ${z}/1,4142 = ${f(z / Math.SQRT2, 2)} mm`] }); }
    // 5. Kapasitas dua las sudut memanjang (S355, metode sederhana)
    { const z = pick(rng, [5, 6, 8]); const l = pick(rng, [100, 150, 200]);
      const a = z / Math.SQRT2; const fv = weldDesignStrength('S355'); const cap = (2 * fv * a * l) / 1000;
      items.push({ topik: 'Las sudut', pekan: '7', text: `Dua las sudut memanjang masing-masing leg ${z} mm dan panjang efektif ${l} mm pada baja S355 (fu = 470 MPa, βw = 0,9, γM2 = 1,25). Berapa kapasitas dua las dalam kN? Gunakan fvw,d = fu/(√3·βw·γM2).`, unit: 'kN', key: cap, tol: 1,
        steps: [`fvw,d = 470/(1,732·0,9·1,25) = ${f(fv, 1)} MPa`, `a = ${z}/√2 = ${f(a, 2)} mm`, `Kapasitas = 2·fvw,d·a·l = 2·${f(fv, 1)}·${f(a, 2)}·${l} = ${f(2 * fv * a * l, 0)} N = ${f(cap, 1)} kN`] }); }
    // 6. Kt lubang
    { const W = pick(rng, [80, 100, 120]); const d = Math.round(W * pick(rng, [0.2, 0.3, 0.4])); const t = pick(rng, [6, 8, 10]); const F = pick(rng, [20, 30, 40]);
      const Kt = ktHole(d / W); const sn = (F * 1000) / ((W - d) * t); const sm = Kt * sn;
      items.push({ topik: 'Konsentrasi tegangan', pekan: '5–6', text: `Pelat lebar ${W} mm, tebal ${t} mm, lubang diameter ${d} mm, ditarik ${F} kN. Berapa tegangan maksimum di tepi lubang? Kt = 3,00 − 3,14r + 3,667r² − 1,527r³ dengan r = d/W (berdasar penampang bersih).`, unit: 'MPa', key: sm, tol: 2,
        steps: [`r = ${d}/${W} = ${f(d / W, 3)}, Kt = ${f(Kt, 3)}`, `σnet = F/((W−d)·t) = ${F * 1000}/${(W - d) * t} = ${f(sn, 1)} MPa`, `σmaks = Kt·σnet = ${f(sm, 1)} MPa`] }); }
  } else {
    // 1. Gain las melintang
    { const phi = 90; const g = directionalGainClosed(phi);
      items.push({ topik: 'Kekuatan las', pekan: '8–9', text: 'Pada metode arah EN 1993-1-8, berapa kali lebih kuat las sudut yang dibebani melintang (φ = 90°) dibanding memanjang? Jawab sebagai rasio (hingga 2 desimal).', unit: '×', key: g, tol: 1,
        steps: ['Syarat gabungan: √(3·cos²φ + 2·sin²φ). Memanjang (φ = 0): √3. Melintang (φ = 90°): √2.', 'Gain = √3/√(3 − sin²φ) = √3/√2 = 1,2247'] }); }
    // 2. Umur FAT
    { const FAT = pick(rng, [80, 90, 112]); const range = pick(rng, [60, 80, 100, 120]); const N = cyclesToFailure(FAT, range);
      items.push({ topik: 'Fatigue', pekan: '10–11', text: `Detail las kelas FAT ${FAT} dibebani rentang tegangan konstan ${range} MPa. Berapa siklus sampai gagal? N = 2·10⁶·(FAT/Δσ)³.`, unit: 'siklus', key: N, tol: 2,
        steps: [`FAT/Δσ = ${FAT}/${range} = ${f(FAT / range, 4)}`, `N = 2·10⁶·${f(FAT / range, 4)}³ = ${f(N, 0)} siklus`] }); }
    // 3. Miner dua blok
    { const FAT = 90; const r1 = pick(rng, [100, 120]); const r2 = pick(rng, [60, 70]);
      const n1 = pick(rng, [50000, 100000, 200000]); const n2 = pick(rng, [500000, 1000000, 2000000]);
      const m = miner([{ range: r1, n: n1 }, { range: r2, n: n2 }], FAT);
      items.push({ topik: 'Fatigue', pekan: '11', text: `Detail FAT ${FAT} menerima ${n1} siklus pada Δσ = ${r1} MPa dan ${n2} siklus pada Δσ = ${r2} MPa. Berapa total kerusakan Miner D?`, unit: '', key: m.D, tol: 2,
        steps: [`N1 = 2·10⁶·(${FAT}/${r1})³ = ${f(m.rows[0].N, 0)}, D1 = ${n1}/N1 = ${f(m.rows[0].D, 4)}`, `N2 = 2·10⁶·(${FAT}/${r2})³ = ${f(m.rows[1].N, 0)}, D2 = ${n2}/N2 = ${f(m.rows[1].D, 4)}`, `D = D1 + D2 = ${f(m.D, 4)}`] }); }
    // 4. K
    { const s = pick(rng, [80, 100, 150, 200]); const a = pick(rng, [2, 4, 5, 8]); const K = stressIntensity(s, a, 1.12);
      items.push({ topik: 'Fraktur', pekan: '12', text: `Retak tepi sedalam ${a} mm pada pelat bertegangan ${s} MPa (Y = 1,12). Berapa faktor intensitas tegangan K = Y·σ·√(π·a)?`, unit: 'MPa√m', key: K, tol: 2,
        steps: [`a = ${a} mm = ${a / 1000} m`, `√(π·a) = √(${f(Math.PI * a / 1000, 5)}) = ${f(Math.sqrt(Math.PI * a / 1000), 4)}`, `K = 1,12·${s}·${f(Math.sqrt(Math.PI * a / 1000), 4)} = ${f(K, 2)} MPa√m`] }); }
    // 5. Tebal silinder
    { const P = pick(rng, [1.0, 1.6, 2.0]); const Di = pick(rng, [800, 1000, 1200]); const S = pick(rng, [120, 138]); const E = pick(rng, [1.0, 0.85, 0.7]);
      const t = asmeCylinder(P, Di / 2, S, E).tCirc;
      items.push({ topik: 'Bejana tekan', pekan: '13', text: `Silinder bejana tekan Di = ${Di} mm, tekanan ${f(P, 1)} MPa, S = ${S} MPa, E = ${f(E, 2)}, tanpa korosi. Berapa tebal minimum t = P·R/(S·E − 0,6·P) (R = jari-jari dalam)?`, unit: 'mm', key: t, tol: 1,
        steps: [`R = ${Di}/2 = ${Di / 2} mm`, `Penyebut = ${S}·${f(E, 2)} − 0,6·${f(P, 1)} = ${f(S * E - 0.6 * P, 3)}`, `t = ${f(P, 1)}·${Di / 2}/${f(S * E - 0.6 * P, 3)} = ${f(t, 3)} mm`] }); }
    // 6. Tegangan sisa tekan
    { const W = pick(rng, [150, 200, 300]); const b = pick(rng, [15, 20, 30]); const sy = pick(rng, [355, 460]);
      const r = residualBalance({ W, b, sigY: sy });
      items.push({ topik: 'Tegangan sisa', pekan: '14', text: `Pelat lebar ${W} mm dengan zona tarik sisa selebar ${b} mm bertegangan ${sy} MPa (σy). Berapa tegangan tekan sisa di sisanya? Gaya total nol.`, unit: 'MPa', key: r.sc, tol: 1,
        steps: [`σt·b = σc·(W − b)`, `σc = ${sy}·${b}/(${W} − ${b}) = ${f(r.sc, 2)} MPa`] }); }
  }
  return { nim, set, items };
}

/** Penilaian satu jawaban: toleransi relatif dalam persen. */
export function judgeAnswer(value, key, tolPct) {
  if (!Number.isFinite(value)) return { status: 'kosong' };
  const diff = ((value - key) / key) * 100;
  if (Math.abs(diff) <= tolPct) return { status: 'ok', diff };
  const r = value / key;
  const near = (x, t) => Math.abs(Math.log10(x / t)) < 0.08;
  if (near(r, 1000) || near(r, 0.001)) return { status: 'salah', diff, msg: 'Selisih sekitar 1000 kali: periksa satuan.' };
  return { status: 'periksa', diff, msg: r > 1 ? 'Lebih besar dari kunci.' : 'Lebih kecil dari kunci.' };
}
