// Properti penampang. Satuan: mm, mm², mm⁴, mm³. Fungsi murni.

export function rect({ b, h }) {
  const I = (b * h ** 3) / 12;
  return { A: b * h, I, W: I / (h / 2), ymax: h / 2 };
}

/** Tabung persegi (hollow), tebal dinding t. */
export function hollowRect({ b, h, t }) {
  const bi = b - 2 * t;
  const hi = h - 2 * t;
  if (bi <= 0 || hi <= 0) throw new Error('Tebal dinding terlalu besar');
  const I = (b * h ** 3 - bi * hi ** 3) / 12;
  return { A: b * h - bi * hi, I, W: I / (h / 2), ymax: h / 2 };
}

/** Profil I simetris (tiga pelat dilas): sayap bf × tf, tinggi total h, tebal badan tw. */
export function iSection({ bf, tf, h, tw }) {
  const hw = h - 2 * tf;
  if (hw <= 0 || tw > bf) throw new Error('Dimensi tidak valid');
  const I = (bf * h ** 3 - (bf - tw) * hw ** 3) / 12;
  return { A: 2 * bf * tf + hw * tw, I, W: I / (h / 2), ymax: h / 2, hw };
}

/** Tegangan lentur σ [MPa] dari momen M [kN·m] dan W [mm³]. */
export function bendingStress(M_kNm, W) {
  return (M_kNm * 1e6) / W;
}
