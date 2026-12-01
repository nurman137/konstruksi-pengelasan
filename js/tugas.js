// Pembangkit soal personal berbasis NIM dan kunci jawaban analitik.
// Fungsi murni, tanpa DOM, agar bisa diuji.

/** Hash teks → bilangan 32-bit (cyrb53 diringkas). */
export function hashText(str) {
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  for (let i = 0; i < str.length; i++) {
    const ch = str.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (h2 >>> 0) ^ (h1 >>> 0);
}

/** Generator acak deterministik (mulberry32). */
export function makeRng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function normalizeNim(s) {
  return String(s || '').trim().toUpperCase().replace(/\s+/g, '');
}

export const E_BAJA = 210000; // MPa

/** Kunci analitik balok sederhana persegi panjang. Satuan: N, mm, MPa. */
export function keyBeam({ kind, L, b, h, load }) {
  const I = (b * h ** 3) / 12; // mm⁴
  const W = (b * h ** 2) / 6; // mm³
  let R, M, delta;
  if (kind === 'titik') {
    R = load / 2; // N
    M = (load * L) / 4; // N·mm
    delta = (load * L ** 3) / (48 * E_BAJA * I);
  } else {
    // beban merata, load = w dalam N/mm
    R = (load * L) / 2;
    M = (load * L ** 2) / 8;
    delta = (5 * load * L ** 4) / (384 * E_BAJA * I);
  }
  return { I, W, R, M, sigma: M / W, delta };
}

const pick = (rng, arr) => arr[Math.floor(rng() * arr.length)];

/** Tugas P1: dua kasus balok baja persegi panjang, tumpuan sederhana. */
export function generateP1(nimRaw) {
  const nim = normalizeNim(nimRaw);
  const rng = makeRng(hashText('P1|' + nim));
  for (let attempt = 0; attempt < 500; attempt++) {
    const L = pick(rng, [1500, 1750, 2000, 2250, 2500, 2750, 3000]); // mm
    const b = pick(rng, [30, 40, 50, 60]);
    const h = pick(rng, [60, 80, 100, 120]);
    if (h <= b || L < 12 * h) continue; // L/h ≥ 12 agar teori balok cukup akurat untuk FEM solid
    const P = pick(rng, [4, 5, 6, 8, 10, 12, 15, 20]) * 1000; // N
    const w = pick(rng, [2, 3, 4, 5, 6, 8, 10]); // N/mm = kN/m
    const A = keyBeam({ kind: 'titik', L, b, h, load: P });
    const B = keyBeam({ kind: 'merata', L, b, h, load: w });
    const ok = (k) => k.sigma >= 20 && k.sigma <= 160 && k.delta >= 0.5 && k.delta <= L / 150;
    if (!ok(A) || !ok(B)) continue;
    return {
      nim, E: E_BAJA,
      A: { kind: 'titik', L, b, h, load: P, key: A },
      B: { kind: 'merata', L, b, h, load: w, key: B },
    };
  }
  throw new Error('Gagal membangkitkan soal'); // tidak diharapkan terjadi
}

/** Umpan balik atas satu nilai terhadap kunci. */
export function judge(value, key, tolPct, kind) {
  if (!Number.isFinite(value) || value <= 0) return { status: 'kosong', msg: '' };
  const r = value / key;
  const diff = (r - 1) * 100;
  if (Math.abs(diff) <= tolPct) return { status: 'ok', diff, msg: 'Sesuai kunci.' };
  const near = (x, t) => Math.abs(Math.log10(x / t)) < 0.08;
  if (near(r, 1000) || near(r, 0.001)) return { status: 'salah', diff, msg: 'Selisih sekitar 1000 kali: kemungkinan satuan tertukar (mm dan m, atau N dan kN).' };
  if (near(r, 1e6) || near(r, 1e-6)) return { status: 'salah', diff, msg: 'Selisih sekitar sejuta kali: periksa pangkat satuan (mm² dan m², atau N·mm dan kN·m).' };
  if (kind === 'sigma') {
    return r > 1
      ? { status: 'periksa', diff, msg: 'Lebih besar dari kunci. Pada FEM, cek apakah angka dibaca di titik beban atau tumpuan (singularitas). Baca di tengah bentang, sisi bawah. Pada hitungan tangan, cek nilai W.' }
      : { status: 'periksa', diff, msg: 'Lebih kecil dari kunci. Pada FEM, mesh mungkin terlalu kasar sehingga puncak tegangan teredam: perhalus mesh. Pada hitungan tangan, cek momen maksimum dan W.' };
  }
  if (kind === 'delta') {
    return r > 1
      ? { status: 'periksa', diff, msg: 'Lebih besar dari kunci. Cek modulus elastisitas E, momen inersia I, dan apakah tumpuan terlalu lunak.' }
      : { status: 'periksa', diff, msg: 'Lebih kecil dari kunci. Cek E, I, dan apakah tumpuan terlalu kaku (misalnya menjepit kedua ujung).' };
  }
  return { status: 'periksa', diff, msg: 'Periksa kesetimbangan gaya: reaksi harus sama dengan beban total dibagi dua pada kasus simetris.' };
}
