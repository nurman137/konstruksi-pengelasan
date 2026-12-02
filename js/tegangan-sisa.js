// Tegangan sisa dan masukan panas. Fungsi murni, tanpa DOM. Hanya untuk belajar.
// Satuan: tegangan MPa, panjang mm, suhu K atau °C, tegangan listrik V, arus A, kecepatan mm/s.

export const ALPHA_STEEL = 12e-6; // 1/K, koefisien muai baja karbon (contoh)
export const E_STEEL = 210000; // MPa

/** Kesetimbangan tegangan sisa memanjang pada pelat lebar W dengan zona tarik selebar b di tengah (las).
 *  Gaya total nol: σt·b = σc·(W − b). η = rasio σt terhadap luluh (1 = mencapai luluh). */
export function residualBalance({ W, b, sigY, eta = 1 }) {
  const st = eta * sigY;
  const sc = (st * b) / (W - b);
  return { st, sc, ratio: b / (W - b) };
}

/** Suhu naik yang membuat baja yang sepenuhnya tertahan mencapai luluh: ΔT = σy / (E·α). */
export const deltaTYield = (sigY, E = E_STEEL, alpha = ALPHA_STEEL) => sigY / (E * alpha);

/** Tegangan akibat pendinginan tertahan penuh dari ΔT: σ = E·α·ΔT, dibatasi luluh. */
export const restrainedStress = (dT, sigY, E = E_STEEL, alpha = ALPHA_STEEL) => Math.min(E * alpha * dT, sigY);

/** Efisiensi termal proses menurut EN 1011-1 (contoh nilai; perlu tinjauan): 111 MMA 0,8; 121 SAW 1,0; 135 MAG 0,8; 141 TIG 0,6. */
export const PROCESS_K = {
  111: { nama: 'Las busur manual (111)', k: 0.8 },
  121: { nama: 'Las busur terendam (121)', k: 1.0 },
  135: { nama: 'MAG (135)', k: 0.8 },
  141: { nama: 'TIG (141)', k: 0.6 },
};

/** Masukan panas Q [kJ/mm] = k·U·I / (v·1000), v dalam mm/s. */
export const heatInput = ({ U, I, v, k }) => (k * U * I) / (v * 1000);

/** Sisa tegangan sisa tarik setelah pengurangan fraksi `relief` (0 sampai 1), mis. dari perlakuan panas pasca las. */
export const afterRelief = (st, relief) => st * (1 - relief);

/** Pengaruh pada fatigue las apa adanya: tegangan lokal maksimum = σbeban,maks + σsisa, dibatasi luluh. Rentang Δσ tidak berubah. */
export function localMax({ sigMaxLoad, sigRes, sigY }) {
  const raw = sigMaxLoad + sigRes;
  return { raw, local: Math.min(raw, sigY), yields: raw > sigY };
}
