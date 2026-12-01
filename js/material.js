// Kurva tegangan-regangan teknik untuk belajar. Nilai adalah angka tipikal ilustrasi, bukan spesifikasi.
// Satuan: tegangan MPa, regangan tanpa satuan (0,01 = 1%).

export const MATERIALS = {
  S355: {
    name: 'Baja struktural S355', short: 'S355', E: 210000, Re: 355, Rm: 510, A: 0.22,
    type: 'plateau', epsSh: 0.02, epsU: 0.13, yieldLabel: 'Re (titik luluh)',
    note: 'Ada dataran luluh yang jelas: regangan bertambah pada tegangan hampir tetap, lalu mengeras.',
  },
  S690: {
    name: 'Baja kekuatan tinggi S690', short: 'S690', E: 210000, Re: 690, Rm: 800, A: 0.14,
    type: 'offset', n: 20, yieldLabel: 'Rp0,2 (luluh offset 0,2%)',
    note: 'Tidak ada dataran luluh. Luluh ditetapkan lewat garis offset 0,2%.',
  },
  AL6082: {
    name: 'Aluminium 6082-T6 (utuh)', short: 'Al 6082-T6', E: 70000, Re: 260, Rm: 310, A: 0.10,
    type: 'offset', n: 20, yieldLabel: 'Rp0,2 (luluh offset 0,2%)',
    note: 'Modulus elastisitas hanya sepertiga baja, sehingga regangan elastis tiga kali lebih besar pada tegangan sama.',
  },
  AL6082HAZ: {
    name: 'Aluminium 6082-T6 di HAZ setelah las', short: 'Al 6082 (HAZ)', E: 70000, Re: 125, Rm: 185, A: 0.12,
    type: 'offset', n: 9, yieldLabel: 'Rp0,2 (luluh offset 0,2%)',
    note: 'Panas las melunakkan paduan yang diperkuat perlakuan panas: kekuatan di HAZ turun hingga sekitar separuh (nilai ilustrasi).',
  },
};

/** Titik sampel kurva [{eps, sigma}], eps naik monoton. Berakhir di regangan patah A. */
export function sampleCurve(m) {
  const pts = [];
  const push = (eps, sigma) => pts.push({ eps, sigma });
  const E = m.E;
  let epsU;
  if (m.type === 'plateau') {
    const epsY = m.Re / E;
    for (let i = 0; i <= 40; i++) push((epsY * i) / 40, E * ((epsY * i) / 40));
    push(m.epsSh, m.Re);
    for (let i = 1; i <= 200; i++) {
      const t = i / 200;
      push(m.epsSh + (m.epsU - m.epsSh) * t, m.Re + (m.Rm - m.Re) * (1 - (1 - t) ** 2));
    }
    epsU = m.epsU;
  } else {
    const N = 300;
    for (let i = 0; i <= N; i++) {
      const s = (m.Rm * i) / N;
      push(s / E + 0.002 * (s / m.Re) ** m.n, s);
    }
    epsU = pts[pts.length - 1].eps;
  }
  const A = Math.max(m.A, epsU + 0.01);
  for (let i = 1; i <= 100; i++) {
    const t = i / 100;
    push(epsU + (A - epsU) * t, m.Rm - (m.Rm - 0.8 * m.Rm) * t * t);
  }
  return pts;
}

/** Tegangan pada regangan eps (interpolasi linear pada kurva sampel). */
export function stressAt(pts, eps) {
  if (eps <= 0) return 0;
  const last = pts[pts.length - 1];
  if (eps >= last.eps) return last.sigma;
  let lo = 0;
  let hi = pts.length - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (pts[mid].eps <= eps) lo = mid; else hi = mid;
  }
  const a = pts[lo];
  const b = pts[hi];
  return b.eps === a.eps ? b.sigma : a.sigma + ((b.sigma - a.sigma) * (eps - a.eps)) / (b.eps - a.eps);
}

/** Regangan tempat tegangan pertama kali mencapai sigma (pada sisi naik kurva). */
export function strainAtStress(pts, sigma) {
  for (let i = 1; i < pts.length; i++) {
    if (pts[i].sigma >= sigma) {
      const a = pts[i - 1];
      const b = pts[i];
      return b.sigma === a.sigma ? a.eps : a.eps + ((b.eps - a.eps) * (sigma - a.sigma)) / (b.sigma - a.sigma);
    }
  }
  return pts[pts.length - 1].eps;
}

/** Titik-titik penting kurva. */
export function keyPoints(m, pts = sampleCurve(m)) {
  const yieldEps = m.type === 'plateau' ? m.Re / m.E : strainAtStress(pts, m.Re);
  let rm = pts[0];
  for (const p of pts) if (p.sigma > rm.sigma) rm = p;
  const last = pts[pts.length - 1];
  return { yield: { eps: yieldEps, sigma: m.Re }, rm: { eps: rm.eps, sigma: rm.sigma }, fracture: last };
}

/** Keadaan benda pada regangan eps. */
export function stateAt(m, pts, eps) {
  const k = keyPoints(m, pts);
  if (eps >= k.fracture.eps - 1e-12) return { id: 'patah', label: 'Patah' };
  if (eps > k.rm.eps) return { id: 'necking', label: 'Penyempitan lokal (necking)' };
  if (eps > k.yield.eps) return { id: 'plastis', label: 'Plastis (sudah luluh)' };
  return { id: 'elastis', label: 'Elastis (kembali seperti semula)' };
}

/** Jika beban dilepas dari regangan eps: lintasan turun sejajar kemiringan elastis. Regangan sisa = eps − σ/E. */
export function unload(m, pts, eps) {
  const sigma = stressAt(pts, eps);
  return { sigma, elastic: sigma / m.E, permanent: Math.max(0, eps - sigma / m.E) };
}

/** Batang tarik: F [kN], A [mm²], L [mm]. Hanya valid selama tegangan elastis. */
export function tensileBar(m, { F, A, L }) {
  const sigma = (F * 1000) / A;
  const eps = sigma / m.E;
  const dL = eps * L;
  const util = sigma / m.Re;
  return { sigma, eps, dL, util, yielded: sigma > m.Re };
}
