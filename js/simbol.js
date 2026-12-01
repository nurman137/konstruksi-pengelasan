// Simbol las: model data, teks pada simbol, pembacaan, konversi ISO/AWS, dan pembangkit soal.
// Fungsi murni, tanpa DOM. Gambar disederhanakan untuk belajar; rujuk ISO 2553 dan AWS A2.4 untuk rincian.
// Satuan ukuran: mm (AWS A2.4 juga mengizinkan inci; di sini mm agar konsisten dengan mata kuliah).

export const TYPES = {
  fillet: { name: 'Las sudut (fillet)', groove: false },
  square: { name: 'Las tumpul alur I (square)', groove: true },
  V: { name: 'Las tumpul alur V', groove: true },
  U: { name: 'Las tumpul alur U', groove: true },
};
export const SIDES = { arrow: 'Sisi panah', other: 'Sisi lain', both: 'Kedua sisi' };
export const CONTOURS = { none: 'Tanpa tanda', flush: 'Rata (flush)', convex: 'Cembung (convex)', concave: 'Cekung (concave)' };
export const STANDARDS = { ISO: 'ISO 2553 (sistem A: garis utuh dan putus-putus)', AWS: 'AWS A2.4 (satu garis referensi)' };

export const throatFromLeg = (z) => z / Math.SQRT2;
export const legFromThroat = (a) => a * Math.SQRT2;
/** ISO: (e) adalah celah antar elemen. AWS: pitch diukur dari pusat ke pusat. */
export const awsPitchFromGap = (length, gap) => length + gap;
export const isoGapFromPitch = (length, pitch) => pitch - length;

export const defaultSpec = () => ({
  std: 'ISO', type: 'fillet', side: 'arrow', sizeKind: 'z', size: 6, length: 0, n: 1, spacing: 0,
  allAround: false, field: false, contour: 'none', process: '',
});

/** Daftar kesalahan isian (kosong jika sah). */
export function validate(s) {
  const err = [];
  if (!(s.size >= 0)) err.push('Ukuran tidak boleh negatif.');
  if (s.type === 'fillet' && !(s.size > 0)) err.push('Las sudut perlu ukuran (lebih dari nol).');
  if (s.length < 0) err.push('Panjang tidak boleh negatif.');
  if (s.length === 0 && (s.n > 1 || s.spacing > 0)) err.push('Jumlah segmen atau jarak diisi, tetapi panjang segmen kosong.');
  if (s.length > 0 && s.n > 1 && !(s.spacing > 0)) err.push(s.std === 'ISO' ? 'Las putus-putus (n > 1) perlu jarak (e) antar segmen.' : 'Las putus-putus perlu pitch.');
  if (s.std === 'AWS' && s.length > 0 && s.spacing > 0 && s.spacing <= s.length) err.push('Pitch AWS dihitung pusat ke pusat, jadi harus lebih besar dari panjang segmen.');
  if (s.type !== 'fillet' && s.sizeKind !== 'z' && s.sizeKind !== 'a' && s.sizeKind !== 's') err.push('Jenis ukuran tidak dikenal.');
  return err;
}

/** Teks yang tertulis di kiri dan kanan simbol dasar. */
export function labelsFor(s) {
  let left = '';
  if (s.size > 0) {
    if (s.std === 'ISO') left = s.type === 'fillet' ? `${s.sizeKind}${s.size}` : `s${s.size}`;
    else left = `${s.size}`;
  }
  let right = '';
  if (s.length > 0) {
    if (s.std === 'ISO') {
      right = s.n > 1 ? `${s.n}×${s.length}${s.spacing > 0 ? ` (${s.spacing})` : ''}` : `${s.length}`;
    } else {
      right = s.spacing > 0 ? `${s.length}-${s.spacing}` : `${s.length}`;
    }
  }
  return { left, right };
}

const num = (x) => (Math.round(x * 100) / 100).toLocaleString('id-ID', { maximumFractionDigits: 2 });

/** Pembacaan simbol dalam kalimat Indonesia. */
export function describe(s) {
  const out = [];
  const t = TYPES[s.type];
  // sisi
  if (s.std === 'ISO') {
    out.push(s.side === 'arrow' ? 'Simbol berada pada garis utuh: las di sisi panah.'
      : s.side === 'other' ? 'Simbol berada pada garis putus-putus: las di sisi lain.'
      : 'Simbol ada pada garis utuh dan garis putus-putus: las di kedua sisi.');
  } else {
    out.push(s.side === 'arrow' ? 'Simbol berada di bawah garis referensi: las di sisi panah.'
      : s.side === 'other' ? 'Simbol berada di atas garis referensi: las di sisi lain.'
      : 'Simbol di bawah dan di atas garis referensi: las di kedua sisi.');
  }
  out.push(`Jenis: ${t.name}.`);
  // ukuran
  if (s.type === 'fillet' && s.size > 0) {
    if (s.std === 'ISO' && s.sizeKind === 'a') out.push(`Ukuran a${s.size}: tebal throat a = ${num(s.size)} mm. Setara leg z ≈ ${num(legFromThroat(s.size))} mm (z = a·√2).`);
    else if (s.std === 'ISO') out.push(`Ukuran z${s.size}: panjang kaki (leg) z = ${num(s.size)} mm. Setara throat a ≈ ${num(throatFromLeg(s.size))} mm (a = z/√2).`);
    else out.push(`Ukuran ${s.size}: panjang kaki (leg) las sudut = ${num(s.size)} mm. Throat ≈ ${num(throatFromLeg(s.size))} mm.`);
  } else if (s.type !== 'fillet') {
    out.push(s.size > 0 ? `Kedalaman efektif las (penetrasi) ${num(s.size)} mm.` : 'Tanpa ukuran di kiri: penetrasi penuh pada ketebalan sambungan.');
  }
  // panjang
  if (s.length > 0) {
    if (s.n > 1 && s.spacing > 0) {
      if (s.std === 'ISO') out.push(`Las putus-putus: ${s.n} segmen, tiap segmen ${num(s.length)} mm, celah antar segmen ${num(s.spacing)} mm. Pitch pusat ke pusat = ${num(awsPitchFromGap(s.length, s.spacing))} mm.`);
      else out.push(`Las putus-putus: segmen ${num(s.length)} mm dengan pitch ${num(s.spacing)} mm pusat ke pusat. Celah antar segmen = ${num(isoGapFromPitch(s.length, s.spacing))} mm.`);
    } else if (s.std === 'AWS' && s.spacing > 0) {
      out.push(`Las putus-putus: segmen ${num(s.length)} mm dengan pitch ${num(s.spacing)} mm pusat ke pusat. Celah antar segmen = ${num(isoGapFromPitch(s.length, s.spacing))} mm.`);
    } else out.push(`Panjang las ${num(s.length)} mm.`);
  } else out.push('Tanpa angka panjang: las menerus sepanjang sambungan.');
  // tambahan
  if (s.allAround) out.push('Lingkaran pada sambungan panah dan garis: las keliling (all around).');
  if (s.field) out.push(s.std === 'ISO' ? 'Bendera: las dikerjakan di lokasi pemasangan (site).' : 'Bendera: las dikerjakan di lapangan (field weld).');
  if (s.contour && s.contour !== 'none') out.push(`Tanda kontur: permukaan las dibentuk ${CONTOURS[s.contour].toLowerCase()}.`);
  if (s.process) out.push(s.std === 'ISO' ? `Ekor: proses las ${s.process} (kode proses ISO 4063).` : `Ekor: proses las ${s.process}.`);
  return out;
}

/* ---------- Pembangkit soal ---------- */
const pick = (rng, arr) => arr[Math.floor(rng() * arr.length)];
const shuffle = (rng, arr) => {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
};

export function randomSpec(rng) {
  const std = pick(rng, ['ISO', 'AWS']);
  const type = pick(rng, ['fillet', 'fillet', 'V', 'U', 'square']);
  const size = pick(rng, [4, 5, 6, 8, 10]);
  const intermittent = type === 'fillet' && rng() < 0.4;
  const length = intermittent ? pick(rng, [50, 75, 100]) : 0;
  const n = intermittent && std === 'ISO' ? pick(rng, [2, 3, 4]) : 1;
  const spacing = intermittent ? (std === 'ISO' ? pick(rng, [50, 75, 100]) : length + pick(rng, [50, 75, 100])) : 0;
  return {
    std, type, side: pick(rng, ['arrow', 'other', 'both']),
    sizeKind: type === 'fillet' && std === 'ISO' ? pick(rng, ['a', 'z']) : 'z',
    size: type === 'fillet' ? size : (rng() < 0.5 ? size : 0), length, n, spacing,
    allAround: rng() < 0.25, field: rng() < 0.25, contour: 'none', process: '',
  };
}

/** Soal baca-simbol: pilihan ganda dengan jawaban benar tepat satu, pilihan unik. */
export function makeQuiz(rng) {
  const s = randomSpec(rng);
  const qs = [];
  const mk = (q, correct, wrongs, why) => {
    const opts = shuffle(rng, [correct, ...wrongs.filter((w) => w !== correct)].slice(0, 3));
    qs.push({ q, options: opts, answer: opts.indexOf(correct), why });
  };
  mk('Las ini berada di sisi mana?', SIDES[s.side], Object.values(SIDES),
    s.std === 'ISO' ? 'ISO sistem A: garis utuh = sisi panah, garis putus-putus = sisi lain.' : 'AWS: di bawah garis referensi = sisi panah, di atas = sisi lain.');
  const typeNames = Object.values(TYPES).map((t) => t.name);
  mk('Jenis las apa yang ditunjukkan simbol dasar?', TYPES[s.type].name, typeNames, 'Bentuk simbol dasar meniru penampang las: segitiga untuk las sudut, dua garis untuk alur I, V untuk alur V, U untuk alur U.');
  const extra = (s.allAround ? 'Las keliling (all around)' : '') + (s.allAround && s.field ? ' dan ' : '') + (s.field ? 'las lapangan (bendera)' : '');
  const extraText = extra || 'Tidak ada tambahan (las di bengkel, tidak keliling)';
  mk('Tambahan apa yang tertera pada simbol?', extraText,
    ['Tidak ada tambahan (las di bengkel, tidak keliling)', 'Las keliling (all around)', 'Las lapangan (bendera)', 'Las keliling (all around) dan las lapangan (bendera)'],
    'Lingkaran di sambungan panah dan garis berarti las keliling. Bendera berarti las dikerjakan di lapangan.');
  if (s.type === 'fillet') {
    const l = labelsFor(s).left;
    const kind = s.std === 'ISO' ? s.sizeKind : 'z';
    const correct = kind === 'a' ? `Throat a = ${s.size} mm (setara z ≈ ${num(legFromThroat(s.size))} mm)` : `Leg z = ${s.size} mm (setara a ≈ ${num(throatFromLeg(s.size))} mm)`;
    const wrongs = [
      kind === 'a' ? `Leg z = ${s.size} mm` : `Throat a = ${s.size} mm`,
      kind === 'a' ? `Throat a = ${num(throatFromLeg(s.size))} mm` : `Leg z = ${num(legFromThroat(s.size))} mm`,
    ];
    mk(`Angka "${l}" di kiri simbol berarti...`, correct, wrongs,
      s.std === 'AWS' ? 'Pada AWS, angka di kiri simbol las sudut adalah panjang kaki (leg).' : 'Pada ISO, huruf di depan angka menentukan: a = throat, z = leg. a = z/√2.');
  }
  return { spec: s, questions: qs };
}

/** Padanan spesifikasi di standar lain. ISO→AWS: ukuran dinyatakan sebagai leg, pitch = panjang + celah, jumlah segmen
 *  tidak ditulis (AWS memakai panjang-pitch sepanjang sambungan). AWS→ISO: ukuran z, celah = pitch − panjang;
 *  jumlah segmen n ditentukan dari panjang sambungan (di sini diberi 2 sebagai contoh). */
export function convertSpec(s) {
  const out = { ...s };
  if (s.std === 'ISO') {
    out.std = 'AWS';
    if (s.type === 'fillet' && s.sizeKind === 'a') out.size = Math.round(legFromThroat(s.size) * 100) / 100;
    out.sizeKind = 'z';
    out.n = 1;
    out.spacing = s.length > 0 && s.spacing > 0 ? awsPitchFromGap(s.length, s.spacing) : 0;
    out.process = '';
  } else {
    out.std = 'ISO';
    out.sizeKind = s.type === 'fillet' ? 'z' : 's';
    if (s.length > 0 && s.spacing > 0) { out.n = 2; out.spacing = isoGapFromPitch(s.length, s.spacing); } else { out.n = 1; out.spacing = 0; }
    out.process = '';
  }
  return out;
}
