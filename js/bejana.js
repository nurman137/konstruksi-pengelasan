// Bejana tekan: tegangan membran dinding tipis, tebal minimum silinder dan tutup (bentuk ASME VIII Div. 1 UG-27 dan UG-32,
// EN 13445-3 untuk silinder), tekanan kerja maksimum, dan pengaruh efisiensi sambungan las. Fungsi murni, tanpa DOM.
// Satuan: tekanan dan tegangan MPa, panjang mm. Hanya untuk belajar, bukan pengganti perhitungan desain menurut kode.

/** Efisiensi sambungan las tumpul menurut tingkat pemeriksaan radiografi (contoh nilai ASME VIII UW-12, jenis sambungan tumpul). */
export const E_JOINT = {
  penuh: { E: 1.0, nama: 'Radiografi penuh' },
  sebagian: { E: 0.85, nama: 'Radiografi sebagian (spot)' },
  tanpa: { E: 0.7, nama: 'Tanpa radiografi' },
};

/** Tebal pelat yang umum tersedia [mm] (contoh daftar, bukan standar). */
export const PLATES = [6, 8, 10, 12, 14, 16, 18, 20, 22, 25, 28, 30, 32, 36, 40];

/** Tegangan membran dinding tipis pada jari-jari r dan tebal t. */
export const hoopStress = (P, r, t) => (P * r) / t;
export const longStress = (P, r, t) => (P * r) / (2 * t);

/** Silinder, tegangan keliling dan memanjang (ASME UG-27). R = jari-jari dalam [mm].
 *  Berlaku untuk t ≤ R/2 dan P ≤ 0,385·S·E (tegangan keliling). */
export function asmeCylinder(P, R, S, E) {
  const tCirc = (P * R) / (S * E - 0.6 * P);
  const tLong = (P * R) / (2 * S * E + 0.4 * P);
  const t = Math.max(tCirc, tLong);
  return { tCirc, tLong, t, governs: tCirc >= tLong ? 'keliling' : 'memanjang', valid: P <= 0.385 * S * E && t <= R / 2 };
}

/** Tutup elips 2:1 (UG-32): D = diameter dalam. Tutup setengah bola: R = jari-jari dalam. */
export const asmeEllipsoid = (P, D, S, E) => (P * D) / (2 * S * E - 0.2 * P);
export const asmeHemisphere = (P, R, S, E) => (P * R) / (2 * S * E - 0.2 * P);

/** Tekanan kerja maksimum dari tebal yang tersedia (balikan rumus tebal). */
export const mawpCylinder = (t, R, S, E) => (S * E * t) / (R + 0.6 * t);
export const mawpEllipsoid = (t, D, S, E) => (2 * S * E * t) / (D + 0.2 * t);

/** Silinder menurut EN 13445-3: e = p·Di / (2·f·z − p). f tegangan rancangan, z koefisien sambungan. */
export const en13445Cylinder = (p, Di, f, z) => (p * Di) / (2 * f * z - p);

/** Tebal pelat standar terkecil yang tidak kurang dari tReq. */
export function standardPlate(tReq) {
  return PLATES.find((p) => p >= tReq) ?? null;
}

/** Perhitungan lengkap: kondisi berkorosi memakai jari-jari dan diameter dalam ditambah c, lalu tebal nominal ditambah c. */
export function designVessel({ P, Di, S, E, c = 0 }) {
  const R = Di / 2 + c;
  const cyl = asmeCylinder(P, R, S, E);
  const ell = asmeEllipsoid(P, Di + 2 * c, S, E);
  const hem = asmeHemisphere(P, R, S, E);
  return {
    R, cyl, ell, hem,
    shellNominal: cyl.t + c, ellNominal: ell + c, hemNominal: hem + c,
    shellPlate: standardPlate(cyl.t + c), ellPlate: standardPlate(ell + c),
  };
}

/** Tekanan kerja maksimum silinder dengan pelat t [mm] pada kondisi berkorosi (t dikurangi c). */
export function mawpWithPlate({ t, Di, S, E, c = 0 }) {
  return mawpCylinder(t - c, Di / 2 + c, S, E);
}
