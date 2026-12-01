// Desain sambungan: geometri alur las, volume las per meter, dan kekuatan las penuh. Fungsi murni, tanpa DOM.
// Dimensi persiapan di sini adalah contoh belajar. Nilai resmi ada pada ISO 9692-1 (batas desain, bukan toleransi).
import { weldDesignStrength } from './tegangan.js';

export const FY = { S235: 235, S275: 275, S355: 355 }; // MPa, tegangan luluh nominal
export const RHO_STEEL = 7.85e-6; // kg/mm³

export const KINDS = {
  I: 'Alur I (square), tanpa bevel',
  V: 'Alur V tunggal',
  X: 'Alur X (V ganda simetris)',
};

const rad = (d) => (d * Math.PI) / 180;

/** Luas poligon (rumus tali sepatu). Titik [{x, y}]. */
export function polygonArea(pts) {
  let s = 0;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % pts.length];
    s += a.x * b.y - b.x * a.y;
  }
  return Math.abs(s) / 2;
}

/** Kesalahan isian persiapan (kosong jika sah). t tebal, alpha sudut apit [derajat], b celah akar, c tinggi akar [mm]. */
export function validateGroove(kind, { t, alpha, b, c }) {
  const e = [];
  if (!(t > 0)) e.push('Tebal pelat harus lebih dari nol.');
  if (b < 0 || c < 0) e.push('Celah dan tinggi akar tidak boleh negatif.');
  if (kind !== 'I') {
    if (!(alpha > 0 && alpha < 180)) e.push('Sudut apit harus antara 0° dan 180°.');
    if (c >= t) e.push('Tinggi akar harus lebih kecil dari tebal pelat.');
  }
  return e;
}

/** Penampang alur (daerah yang diisi logam las), tanpa kelebihan penguatan. Sumbu y ke bawah dari permukaan atas; x dari garis tengah.
 *  Hasil: {area, polygons, depth, halfWidthTop}. */
export function grooveSection(kind, p) {
  const { t, alpha, b, c } = p;
  const g = b / 2;
  if (kind === 'I') {
    const pts = [{ x: -g, y: 0 }, { x: g, y: 0 }, { x: g, y: t }, { x: -g, y: t }];
    return { area: b * t, polygons: [pts], depth: t, halfWidthTop: g };
  }
  const tan = Math.tan(rad(alpha / 2));
  if (kind === 'V') {
    const h = t - c;
    const w = h * tan;
    const pts = [{ x: -g - w, y: 0 }, { x: g + w, y: 0 }, { x: g, y: h }, { x: g, y: t }, { x: -g, y: t }, { x: -g, y: h }];
    return { area: h * (b + w) + b * c, polygons: [pts], depth: h, halfWidthTop: g + w };
  }
  // X: dua alur simetris, tinggi akar di tengah
  const h = (t - c) / 2;
  const w = h * tan;
  const pts = [
    { x: -g - w, y: 0 }, { x: g + w, y: 0 }, { x: g, y: h }, { x: g, y: h + c },
    { x: g + w, y: t }, { x: -g - w, y: t }, { x: -g, y: h + c }, { x: -g, y: h },
  ];
  return { area: 2 * h * (b + w) + b * c, polygons: [pts], depth: h, halfWidthTop: g + w };
}

/** Massa logam las yang diperlukan per meter sambungan [kg/m], hanya untuk alur (tanpa kelebihan penguatan, percikan, atau efisiensi deposisi). */
export const massPerMeter = (areaMm2) => areaMm2 * 1000 * RHO_STEEL;

/** Throat per las yang diperlukan agar dua las sudut sejajar menyamai kuat leleh pelat tebal t (metode sederhana, per mm panjang).
 *  Hanya perkiraan: beban searah las, tanpa eksentrisitas. */
export function fullStrengthThroat(grade, t, gammaM2 = 1.25) {
  const plate = FY[grade] * t; // N/mm, γM0 = 1,0
  const fvwd = weldDesignStrength(grade, gammaM2);
  return { plate, fvwd, a: plate / (2 * fvwd), z: (plate / (2 * fvwd)) * Math.SQRT2 };
}

/** Penurunan volume akibat pindah dari V ke X pada parameter yang sama, dalam persen. */
export function xSavingPercent(p) {
  const v = grooveSection('V', p).area;
  const x = grooveSection('X', p).area;
  return ((v - x) / v) * 100;
}

/** Luas penampang dua las sudut sama kaki dengan leg z (segitiga siku-siku, tanpa kelebihan penguatan) [mm²]. */
export const doubleFilletArea = (z) => 2 * ((z * z) / 2);
