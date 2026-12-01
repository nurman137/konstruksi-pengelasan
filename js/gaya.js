// Gaya, resultan, dan momen. Fungsi murni.

const rad = (d) => (d * Math.PI) / 180;

/** Komponen gaya F pada sudut deg (derajat dari sumbu x positif, berlawanan jarum jam). */
export function components(F, deg) {
  return { x: F * Math.cos(rad(deg)), y: F * Math.sin(rad(deg)) };
}

/** Resultan beberapa gaya [{F, deg}]. */
export function resultant(forces) {
  let Rx = 0;
  let Ry = 0;
  for (const f of forces) {
    const c = components(f.F, f.deg);
    Rx += c.x;
    Ry += c.y;
  }
  const R = Math.hypot(Rx, Ry);
  let deg = (Math.atan2(Ry, Rx) * 180) / Math.PI;
  if (deg < 0) deg += 360;
  return { Rx, Ry, R, deg };
}

/** Jungkat-jungkit dengan tumpu di tengah. F1 di kiri (jarak d1), F2 di kanan (jarak d2), keduanya ke bawah.
 *  Momen positif = searah jarum jam (sisi kanan turun). */
export function seesaw({ F1, d1, F2, d2 }) {
  const M1 = F1 * d1; // memutar berlawanan jarum jam
  const M2 = F2 * d2; // memutar searah jarum jam
  return { M1, M2, net: M2 - M1, reaction: F1 + F2 };
}

/** Jarak F2 agar seimbang. */
export function balanceDistance({ F1, d1, F2 }) {
  return (F1 * d1) / F2;
}
