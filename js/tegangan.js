// Tegangan lentur, geser, dan kriteria luluh. Fungsi murni, tanpa DOM.
// Satuan: N, mm, MPa (= N/mm²). Sumbu y diukur dari sumbu netral, positif ke atas.
// Konvensi: momen M positif (sagging) menekan serat atas dan menarik serat bawah.
import { rect, iSection } from './section.js';
import { STEELS } from './calc.js';

/** Sifat penampang untuk bentuk 'rect' ({b,h}) atau 'isec' ({bf,tf,h,tw}). */
export function props(shape, d) {
  return shape === 'rect' ? rect(d) : iSection(d);
}

/** Lebar penampang pada tinggi y (tempat tegangan geser dibagi). */
export function widthAt(shape, d, y) {
  if (shape === 'rect') return d.b;
  return Math.abs(y) <= (d.h - 2 * d.tf) / 2 ? d.tw : d.bf;
}

/** Momen pertama luas Q(y): luas di atas level y (atau bawahnya) dikali jarak titik beratnya ke sumbu netral. */
export function firstMoment(shape, d, y) {
  const a = Math.abs(y);
  if (shape === 'rect') return (d.b / 2) * (d.h ** 2 / 4 - a ** 2);
  const hw = d.h - 2 * d.tf;
  if (a <= hw / 2) return d.bf * d.tf * (d.h - d.tf) / 2 + (d.tw / 2) * (hw ** 2 / 4 - a ** 2);
  return (d.bf / 2) * (d.h ** 2 / 4 - a ** 2);
}

/** Tegangan lentur pada tinggi y: σ = −M·y/I. M [N·mm]. Positif = tarik. */
export function bendingAt(shape, d, M, y) {
  return (-M * y) / props(shape, d).I;
}

/** Tegangan geser pada tinggi y: τ = V·Q/(I·t). V [N]. */
export function shearAt(shape, d, V, y) {
  const p = props(shape, d);
  return (V * firstMoment(shape, d, y)) / (p.I * widthAt(shape, d, y));
}

/** Von Mises untuk keadaan σ dan τ (σy = 0). */
export const vonMises = (sigma, tau) => Math.sqrt(sigma ** 2 + 3 * tau ** 2);
/** Von Mises tegangan bidang umum. */
export const vonMisesPlane = (sx, sy, txy) => Math.sqrt(sx ** 2 - sx * sy + sy ** 2 + 3 * txy ** 2);

/** Tegangan utama bidang dan tegangan geser maksimum bidang. */
export function principal(sx, sy, txy) {
  const c = (sx + sy) / 2;
  const R = Math.hypot((sx - sy) / 2, txy);
  return { s1: c + R, s2: c - R, center: c, radius: R, tauMaxPlane: R, theta: 0.5 * Math.atan2(2 * txy, sx - sy) };
}

/** Tresca untuk keadaan bidang (σ3 = 0): selisih terbesar antar tegangan utama. */
export function tresca(sx, sy, txy) {
  const { s1, s2 } = principal(sx, sy, txy);
  return Math.max(Math.abs(s1 - s2), Math.abs(s1), Math.abs(s2));
}

/** Profil sepanjang tinggi: [{y, sigma, tau, vm}] dari serat bawah ke atas. */
export function profile(shape, d, M, V, n = 120) {
  const h = d.h;
  const out = [];
  for (let i = 0; i <= n; i++) {
    const y = -h / 2 + (h * i) / n;
    const sigma = bendingAt(shape, d, M, y);
    const tau = shearAt(shape, d, V, y);
    out.push({ y, sigma, tau, vm: vonMises(sigma, tau) });
  }
  return out;
}

/** Aliran geser pada sambungan badan–sayap profil I: q = V·Qsayap/I [N/mm]. */
export function webFlangeShearFlow(d, V) {
  const p = iSection(d);
  const Qf = (d.bf * d.tf * (d.h - d.tf)) / 2;
  return { q: (V * Qf) / p.I, Qf, I: p.I };
}

/** Kuat geser rancangan las sudut (metode sederhana EN 1993-1-8), MPa. */
export function weldDesignStrength(grade, gammaM2 = 1.25) {
  const { fu, bw } = STEELS[grade];
  return fu / (Math.sqrt(3) * bw * gammaM2);
}

/** Throat per las yang diperlukan agar nWelds las menahan aliran geser q. */
export function requiredThroat(q, fvwd, nWelds = 2) {
  return q / (nWelds * fvwd);
}
