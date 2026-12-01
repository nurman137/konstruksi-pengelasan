// Konversi satuan untuk modul "Satuan dan rasa angka". Faktor ke satuan dasar tiap kategori.

export const CATEGORIES = {
  panjang: { label: 'Panjang', base: 'm', units: { mm: 0.001, cm: 0.01, m: 1, km: 1000 } },
  gaya: { label: 'Gaya', base: 'N', units: { N: 1, kN: 1000, MN: 1e6, kgf: 9.80665 } },
  tegangan: { label: 'Tegangan', base: 'Pa', units: { Pa: 1, kPa: 1e3, MPa: 1e6, GPa: 1e9, 'N/mm²': 1e6, 'kN/mm²': 1e9, 'kg/cm²': 98066.5 } },
  momen: { label: 'Momen', base: 'N·m', units: { 'N·mm': 0.001, 'N·m': 1, 'kN·mm': 1, 'kN·m': 1000 } },
};

export function convert(value, category, from, to) {
  const u = CATEGORIES[category].units;
  return (value * u[from]) / u[to];
}

/** Set satuan yang konsisten: gaya, panjang, hasilnya satuan tegangan. */
export const CONSISTENT_SETS = [
  { force: 'N', length: 'mm', stress: 'MPa (= N/mm²)', note: 'Paling umum di pengelasan dan SolidWorks (MMGS).' },
  { force: 'kN', length: 'mm', stress: 'kN/mm² (= 1000 MPa)', note: 'Hasilnya kecil, hati-hati saat dibaca.' },
  { force: 'kN', length: 'm', stress: 'kPa (= kN/m²)', note: 'Umum di teknik sipil.' },
  { force: 'N', length: 'm', stress: 'Pa (= N/m²)', note: 'Satuan SI murni.' },
];
