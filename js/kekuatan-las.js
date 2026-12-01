// Kekuatan las sudut: arah beban (metode arah dan metode sederhana EN 1993-1-8), sambungan tumpang, dan kelompok las
// pada braket dengan beban eksentris (metode vektor elastis). Fungsi murni, tanpa DOM.
// Satuan: N, mm, MPa. Hanya untuk belajar; bukan pengganti perhitungan desain menurut kode.
import { STEELS } from './calc.js';
import { weldDesignStrength } from './tegangan.js';
import { FY } from './sambungan.js';

const rad = (d) => (d * Math.PI) / 180;

/** Kuat las per satuan throat [N/mm²] menurut metode arah (EN 1993-1-8 pasal 4.5.3.2) untuk gaya per panjang yang membentuk
 *  sudut phi terhadap sumbu las, searah salah satu kaki las. Komponen sejajar sumbu: τ∥ = F·cosφ/a.
 *  Komponen melintang: σ⊥ = τ⊥ = F·sinφ/(√2·a) (bidang throat 45°).
 *  Syarat 1: √(σ⊥² + 3(τ⊥² + τ∥²)) ≤ fu/(βw·γM2).  Syarat 2: σ⊥ ≤ fu/γM2. */
export function directionalStrength(grade, phiDeg, gammaM2 = 1.25) {
  const { fu, bw } = STEELS[grade];
  const s = Math.sin(rad(phiDeg));
  const c = Math.cos(rad(phiDeg));
  const cap1 = fu / (bw * gammaM2) / Math.sqrt(3 * c * c + 2 * s * s);
  const cap2 = Math.abs(s) > 1e-12 ? (Math.SQRT2 * fu) / (gammaM2 * Math.abs(s)) : Infinity;
  const cap = Math.min(cap1, cap2);
  return { cap, cap1, cap2, governs: cap1 <= cap2 ? 'gabungan' : 'normal' };
}

/** Rasio kuat metode arah terhadap metode sederhana pada sudut phi. */
export const directionalGain = (grade, phiDeg, gammaM2 = 1.25) => directionalStrength(grade, phiDeg, gammaM2).cap / weldDesignStrength(grade, gammaM2);

/** Bentuk tertutup rasio itu bila syarat gabungan yang menentukan: √3 / √(3 − sin²φ). */
export const directionalGainClosed = (phiDeg) => Math.sqrt(3) / Math.sqrt(3 - Math.sin(rad(phiDeg)) ** 2);

/** Sambungan tumpang plat tarik: metode sederhana. b, t = lebar dan tebal pelat [mm]; z = leg las [mm]; F = gaya tarik [kN]. */
export function lapJoint({ grade, b, t, z, F, gammaM2 = 1.25 }) {
  const a = z / Math.SQRT2;
  const fvwd = weldDesignStrength(grade, gammaM2);
  const perMm = fvwd * a; // N per mm panjang las
  const Lreq = (F * 1000) / perMm; // mm total panjang las yang perlu
  const plateKN = (b * t * FY[grade]) / 1000; // kuat leleh penampang utuh, γM0 = 1,0
  const Lend = b; // las melintang di ujung pelat sepanjang lebar
  const endKN = (perMm * Lend) / 1000;
  return { a, fvwd, perMm, Lreq, plateKN, endKN, LlongEach: Math.max(0, (Lreq - 0) / 2), weldKNper100: (perMm * 100) / 1000 };
}

/** Kelompok las: dua las vertikal sepanjang l, berjarak d, dengan beban P (N) pada eksentrisitas e (mm) dari titik berat.
 *  Metode vektor elastis dengan las dianggap garis. Sumbu y ke atas, beban P ke bawah, titik berat di (0, 0).
 *  Gaya per panjang las di titik (x, y): fx = (P·e/J)·y,  fy = −P/(2l) − (P·e/J)·x. */
export function bracketGroup({ P, e, l, d }) {
  const J = l ** 3 / 6 + (l * d * d) / 2; // momen inersia polar garis terhadap titik berat [mm³]
  const k = (P * e) / J;
  const at = (x, y) => ({ fx: k * y, fy: -P / (2 * l) - k * x });
  const corner = at(d / 2, l / 2); // sudut terjauh di sisi beban
  return { J, M: P * e, direct: P / (2 * l), at, corner, fmax: Math.hypot(corner.fx, corner.fy) };
}

/** Throat per las yang diperlukan bagi gaya per panjang f [N/mm]. */
export const requiredThroatFromForce = (f, grade, gammaM2 = 1.25) => f / weldDesignStrength(grade, gammaM2);
