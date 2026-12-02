import { stressIntensity, criticalFlaw, charpyEnergy, t0FromRequirement, CHARPY_GRADES, parisCycles, parisCurve, fadCurve, lrMax, assessFlaw } from './fraktur.js';
import { $, fmt, mountQuiz } from './ui.js';

const NS = 'http://www.w3.org/2000/svg';
const el = (name, attrs = {}, text) => {
  const e = document.createElementNS(NS, name);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  if (text !== undefined) e.textContent = text;
  return e;
};
const stat = ([k, v, u]) => `<div class="stat"><div class="k">${k}</div><div class="v">${v}</div><div class="u">${u}</div></div>`;
const sci = (x) => {
  if (!Number.isFinite(x)) return '∞';
  if (x < 1e4) return fmt(x, 0);
  const e = Math.floor(Math.log10(x));
  const sup = String(e).split('').map((c) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[+c]).join('');
  return `${fmt(x / 10 ** e, 2)}×10${sup}`;
};

/** Penggambar grafik garis umum. */
function plot(svg, o) {
  svg.innerHTML = '';
  const g = el('g');
  svg.appendChild(g);
  const L = 56; const R = 424; const T = 16; const B = 232;
  const X = (v) => L + ((v - o.xmin) / (o.xmax - o.xmin)) * (R - L);
  const Y = (v) => B - ((v - o.ymin) / (o.ymax - o.ymin)) * (B - T);
  const clipY = (v) => Math.min(Math.max(v, o.ymin), o.ymax);
  for (const v of o.xticks) {
    g.appendChild(el('line', { x1: X(v), x2: X(v), y1: T, y2: B, class: 'grid' }));
    g.appendChild(el('text', { x: X(v), y: B + 15, 'text-anchor': 'middle', class: 'muted' }, o.fx ? o.fx(v) : fmt(v, 0)));
  }
  for (const v of o.yticks) {
    g.appendChild(el('line', { x1: L, x2: R, y1: Y(v), y2: Y(v), class: 'grid' }));
    g.appendChild(el('text', { x: L - 4, y: Y(v) + 4, 'text-anchor': 'end', class: 'muted' }, o.fy ? o.fy(v) : fmt(v, 0)));
  }
  g.appendChild(el('line', { x1: L, x2: L, y1: T, y2: B, class: 'axis' }));
  g.appendChild(el('line', { x1: L, x2: R, y1: B, y2: B, class: 'axis' }));
  g.appendChild(el('text', { x: (L + R) / 2, y: B + 34, 'text-anchor': 'middle', class: 'muted' }, o.xlabel));
  g.appendChild(el('text', { x: 12, y: (T + B) / 2, 'text-anchor': 'middle', class: 'muted', transform: `rotate(-90 12 ${(T + B) / 2})` }, o.ylabel));
  for (const h of o.hlines || []) {
    g.appendChild(el('line', { x1: L, x2: R, y1: Y(h.y), y2: Y(h.y), stroke: h.color, 'stroke-width': 1.8, 'stroke-dasharray': '6 4' }));
    g.appendChild(el('text', { x: R - 2, y: Y(h.y) - 5, 'text-anchor': 'end', fill: h.color, 'font-weight': 700 }, h.label));
  }
  for (const v of o.vlines || []) {
    g.appendChild(el('line', { x1: X(v.x), x2: X(v.x), y1: T, y2: B, stroke: v.color, 'stroke-width': 1.6, 'stroke-dasharray': '4 3' }));
    const nearRight = X(v.x) > L + (R - L) * 0.7; // label di sisi kiri garis bila garis dekat tepi kanan, agar tidak terpotong
    g.appendChild(el('text', { x: X(v.x) + (nearRight ? -4 : 4), y: T + 12, 'text-anchor': nearRight ? 'end' : 'start', fill: v.color, 'font-weight': 700 }, v.label));
  }
  for (const s of o.series) {
    // titik di luar rentang sumbu dibuang (bukan digepengkan), supaya kurva tidak tampak mendatar di tepi
    const pts = s.pts.filter((p) => p.x >= o.xmin && p.x <= o.xmax && p.y >= o.ymin && p.y <= o.ymax).map((p) => `${X(p.x).toFixed(1)},${Y(p.y).toFixed(1)}`);
    g.appendChild(el('polyline', { points: pts.join(' '), fill: 'none', stroke: s.color, 'stroke-width': s.width || 2.6, 'stroke-linejoin': 'round' }));
  }
  for (const p of o.points || []) {
    g.appendChild(el('circle', { cx: X(p.x), cy: Y(clipY(p.y)), r: 6, fill: p.color, stroke: 'var(--bg)', 'stroke-width': 2 }));
    if (p.label) g.appendChild(el('text', { x: X(p.x) + (p.dx ?? 9), y: Y(clipY(p.y)) + (p.dy ?? -9), 'text-anchor': p.anchor || 'start', fill: p.color, 'font-weight': 700 }, p.label));
  }
}

/* ---------- 2. Charpy ---------- */
$('cGrade').innerHTML = Object.entries(CHARPY_GRADES).map(([k, g]) => `<option value="${k}">${g.nama}: ${g.E} J pada ${g.T > 0 ? '+' : ''}${g.T} °C</option>`).join('');
$('cGrade').value = 'J2';
function renderCharpy() {
  const g = CHARPY_GRADES[$('cGrade').value];
  const T = +$('cT').value; const Td = +$('cD').value;
  $('cTo').textContent = `${fmt(T, 0)} °C`; $('cDo').textContent = `${fmt(Td, 0)} °C`;
  const T0 = t0FromRequirement(g.E, g.T);
  const E = charpyEnergy(T, T0);
  const Ed = charpyEnergy(Td, T0);
  const pts = [];
  for (let t = -100; t <= 60; t += 1) pts.push({ x: t, y: charpyEnergy(t, T0) });
  plot($('svgCharpy'), {
    xmin: -100, xmax: 60, ymin: 0, ymax: 210, xticks: [-100, -60, -20, 20, 60], yticks: [0, 50, 100, 150, 200],
    xlabel: 'suhu (°C)', ylabel: 'energi tumbukan Charpy (J)',
    hlines: [{ y: g.E, color: 'var(--bad)', label: `persyaratan ${g.E} J` }],
    vlines: [{ x: g.T, color: 'var(--good)', label: `suhu uji ${g.T > 0 ? '+' : ''}${g.T} °C` }],
    series: [{ pts, color: 'var(--accent)' }],
    points: [{ x: T, y: E, color: 'var(--blue)', label: `T: ${fmt(E, 0)} J`, dx: -9, dy: 20, anchor: 'end' }, { x: Td, y: Ed, color: 'var(--text)', label: `desain: ${fmt(Ed, 0)} J`, dx: 9, dy: -9, anchor: 'start' }],
  });
  $('cRes').innerHTML = [
    ['Energi pada T terpilih', fmt(E, 0), 'J (model)'],
    ['Titik tengah transisi', fmt(T0, 0), '°C (energi rata-rata dataran)'],
    ['Energi pada suhu desain', fmt(Ed, 0), `J pada ${fmt(Td, 0)} °C`],
  ].map(stat).join('');
  $('cMsg').innerHTML = Td < g.T
    ? `<span style="color:var(--bad)"><b>Suhu desain ${fmt(Td, 0)} °C lebih rendah dari suhu uji ${g.T > 0 ? '+' : ''}${g.T} °C.</b> Persyaratan ${g.E} J tidak dijamin pada suhu itu; menurut kurva model energinya sekitar ${fmt(Ed, 0)} J. Pilih kualitas yang diuji pada suhu sama atau lebih rendah dari suhu desain.</span>`
    : `<b style="color:var(--good)">Suhu desain ${fmt(Td, 0)} °C tidak lebih rendah dari suhu uji.</b> Persyaratan ${g.E} J terjamin pada suhu itu menurut kualitas ini (energi model ${fmt(Ed, 0)} J). Pemilihan akhir tetap mengikuti kode dan tebal pelat.`;
}
['cGrade', 'cT', 'cD'].forEach((id) => { $(id).addEventListener('input', renderCharpy); $(id).addEventListener('change', renderCharpy); });

/* ---------- 3. K dan retak kritis ---------- */
function renderK() {
  const s = +$('kS').value; const a = +$('kA').value; const Y = +$('kY').value; const Km = +$('kK').value;
  $('kSo').textContent = `${fmt(s, 0)} MPa`; $('kAo').textContent = `${fmt(a, 1)} mm`; $('kKo').textContent = `${fmt(Km, 0)} MPa√m`;
  const K = stressIntensity(s, a, Y);
  const ac = criticalFlaw(s, Km, Y);
  const amax = Math.max(100, Math.min(400, ac * 1.4), a * 1.2);
  const pts = [];
  for (let x = 0; x <= amax; x += amax / 120) pts.push({ x, y: stressIntensity(s, x, Y) });
  const ymax = Math.max(120, Km * 1.4);
  plot($('svgK'), {
    xmin: 0, xmax: amax, ymin: 0, ymax, xticks: [0, 0.25, 0.5, 0.75, 1].map((f) => Math.round(f * amax)), yticks: [0, 50, 100, 150, 200].filter((v) => v <= ymax),
    xlabel: 'panjang retak a (mm)', ylabel: 'K (MPa√m)',
    hlines: [{ y: Km, color: 'var(--bad)', label: `Kmat ${fmt(Km, 0)}` }],
    vlines: ac <= amax ? [{ x: ac, color: 'var(--good)', label: `a_c ${fmt(ac, 1)} mm` }] : [],
    series: [{ pts, color: 'var(--accent)' }],
    points: [{ x: Math.min(a, amax), y: K, color: 'var(--blue)', label: `K ${fmt(K, 0)}`, dx: 9, dy: 18 }],
  });
  $('kRes').innerHTML = [
    ['K pada retak ini', fmt(K, 1), 'MPa√m'],
    ['Retak kritis a_c', fmt(ac, 1), 'mm pada σ dan Kmat ini'],
    ['K / Kmat', fmt(K / Km, 2), K >= Km ? 'sudah mencapai ketangguhan' : 'di bawah ketangguhan'],
  ].map(stat).join('');
  $('kBar').style.width = `${Math.min(K / Km, 1.2) / 1.2 * 100}%`;
  $('kBar').style.background = K / Km <= 0.6 ? 'var(--good)' : K / Km <= 1 ? 'var(--warn)' : 'var(--bad)';
  $('kMsg').innerHTML = K >= Km
    ? `<span style="color:var(--bad)"><b>Retak ${fmt(a, 1)} mm sudah melewati ukuran kritis</b> (${fmt(ac, 1)} mm). Menurut LEFM retak ini merambat tak terkendali.</span>`
    : `Retak ${fmt(a, 1)} mm masih di bawah ukuran kritis ${fmt(ac, 1)} mm. Ruang cadangan: retak boleh tumbuh ${fmt(ac / a, 1)} kali lebih panjang sebelum kritis, pada beban yang sama.`;
  $('kSteps').innerHTML = [
    `<b>Faktor intensitas tegangan</b> (a dalam meter).<span class="eq">K = Y · σ · √(π·a) = ${fmt(Y, 2)} · ${fmt(s, 0)} · √(π · ${fmt(a / 1000, 4)}) = ${fmt(K, 1)} MPa√m</span>`,
    `<b>Retak kritis</b> bila K = Kmat.<span class="eq">a_c = (1/π) · (Kmat / (Y·σ))² = (1/π) · (${fmt(Km, 0)} / (${fmt(Y, 2)}·${fmt(s, 0)}))² = ${fmt(ac, 1)} mm</span>`,
    `<b>Dua pelajaran.</b> a_c sebanding dengan (Kmat/σ)²: ketangguhan dua kali lebih besar memperbesar retak kritis empat kali, dan tegangan dua kali lebih besar memperkecilnya empat kali.`,
  ].map((t) => `<li>${t}</li>`).join('');
}
['kS', 'kA', 'kY', 'kK'].forEach((id) => { $(id).addEventListener('input', renderK); $(id).addEventListener('change', renderK); });

/* ---------- 4. Paris ---------- */
function renderParis() {
  let a0 = +$('pA0').value; let af = +$('pAf').value; const dS = +$('pS').value;
  if (af <= a0) { af = a0 + 1; $('pAf').value = String(af); }
  $('pA0o').textContent = `${fmt(a0, 1)} mm`; $('pAfo').textContent = `${fmt(af, 0)} mm`; $('pSo').textContent = `${fmt(dS, 0)} MPa`;
  const Y = 1.12;
  const N = parisCycles({ a0, af, dSigma: dS, Y });
  const curve = parisCurve({ a0, af, dSigma: dS, Y }, 160);
  const pts = curve.map((p) => ({ x: p.N, y: p.a }));
  const Nmax = N * 1.02;
  // porsi umur: waktu untuk tumbuh sampai 2·a0 dan sampai pertengahan
  const Nhalf = parisCycles({ a0, af: Math.min(af, a0 * 2), dSigma: dS, Y });
  plot($('svgParis'), {
    xmin: 0, xmax: Nmax, ymin: 0, ymax: af * 1.1, xticks: [0, 0.25, 0.5, 0.75, 1].map((f) => f * Nmax), yticks: [0, 0.25, 0.5, 0.75, 1].map((f) => Math.round(f * af)),
    fx: (v) => sci(v), xlabel: 'jumlah siklus N', ylabel: 'panjang retak a (mm)',
    series: [{ pts, color: 'var(--accent)' }],
    points: [{ x: 0, y: a0, color: 'var(--blue)', label: `a₀ ${fmt(a0, 1)}`, dx: 9, dy: -8 }, { x: N, y: af, color: 'var(--bad)', label: `a_f ${fmt(af, 0)}`, dx: -9, dy: 18, anchor: 'end' }],
  });
  $('pRes').innerHTML = [
    ['Umur propagasi N', sci(N), 'siklus dari a₀ ke a_f'],
    ['Waktu retak berlipat dua', `${fmt((Nhalf / N) * 100, 0)}%`, 'dari seluruh umur, untuk a₀ → 2·a₀'],
    ['ΔK pada retak awal', fmt((Y * dS * Math.sqrt(Math.PI * a0)) / Math.sqrt(1000), 1), 'MPa√m'],
  ].map(stat).join('');
  $('pSteps').innerHTML = [
    `<b>Bentuk tertutup</b> untuk m = 3 (ΔK dalam N/mm^(3/2), a dalam mm).<span class="eq">N = 2 / (C · (Y·Δσ·√π)³) · (a₀^(−1/2) − a_f^(−1/2)) = ${sci(N)} siklus</span>`,
    `<b>Δσ dua kali lebih besar</b> memperpendek umur 2³ = 8 kali, seperti pada kurva S-N.`,
    `<b>Retak awal lebih kecil</b> memperpanjang umur: ukuran cacat terkecil yang masih bisa dideteksi menentukan interval inspeksi.`,
  ].map((t) => `<li>${t}</li>`).join('');
}
['pA0', 'pAf', 'pS'].forEach((id) => { $(id).addEventListener('input', renderParis); });

/* ---------- 5. FAD ---------- */
const MAT = { sigY: 355, sigU: 510, E: 210000, Y: 1.12 };
function renderFad() {
  const s = +$('fS').value; const a = +$('fA').value; const Km = +$('fK').value;
  $('fSo').textContent = `${fmt(s, 0)} MPa`; $('fAo').textContent = `${fmt(a, 1)} mm`; $('fKo').textContent = `${fmt(Km, 0)} MPa√m`;
  const r = assessFlaw({ sigma: s, a, Y: MAT.Y, Kmat: Km, sigY: MAT.sigY, sigU: MAT.sigU, E: MAT.E });
  const curve = [];
  for (let L = 0; L <= r.LrM + 1e-9; L += r.LrM / 120) curve.push({ x: L, y: fadCurve(L, MAT.E, MAT.sigY) });
  plot($('svgFad'), {
    xmin: 0, xmax: 1.4, ymin: 0, ymax: 1.3, xticks: [0, 0.35, 0.7, 1.05, 1.4], yticks: [0, 0.25, 0.5, 0.75, 1, 1.25],
    fx: (v) => fmt(v, 2), fy: (v) => fmt(v, 2), xlabel: 'Lr = σ / σy', ylabel: 'Kr = K / Kmat',
    vlines: [{ x: r.LrM, color: 'var(--muted)', label: `Lr maks ${fmt(r.LrM, 2)}` }],
    series: [{ pts: curve, color: 'var(--accent)' }],
    points: [{ x: Math.min(r.Lr, 1.4), y: r.Kr, color: r.safe ? 'var(--good)' : 'var(--bad)', label: r.safe ? 'aman' : 'tidak aman', dx: 9, dy: -9 }],
  });
  $('fRes').innerHTML = [
    ['Lr = σ/σy', fmt(r.Lr, 2), `batas Lr maks ${fmt(r.LrM, 2)}`],
    ['Kr = K/Kmat', fmt(r.Kr, 2), `K = ${fmt(r.K, 1)} MPa√m`],
    ['Batas kurva pada Lr ini', fmt(r.f, 2), r.Lr > r.LrM ? 'di luar Lr maks' : 'harus di atas Kr'],
  ].map(stat).join('');
  $('fMsg').innerHTML = r.Lr > r.LrM
    ? '<span style="color:var(--bad)"><b>Di luar Lr maksimum:</b> tegangan melewati batas runtuh plastis. Penampang gagal oleh luluh, apa pun ukuran retaknya.</span>'
    : r.safe
      ? `<b style="color:var(--good)">Titik di dalam kurva: dinyatakan aman.</b> Kr ${fmt(r.Kr, 2)} berada di bawah batas ${fmt(r.f, 2)}.${r.Lr > 0.7 ? ' Lr tinggi berarti dekat luluh, jadi kegagalan lebih mungkin lewat runtuh plastis daripada patah getas.' : ''}`
      : `<span style="color:var(--bad)"><b>Titik di luar kurva: tidak aman.</b> ${r.Kr >= 1 ? 'K sudah melewati ketangguhan (patah getas).' : 'K mendekati ketangguhan saat penampang sudah banyak yang meluluh (interaksi keduanya).'} Perkecil cacat, turunkan tegangan, atau gunakan bahan yang lebih tangguh.</span>`;
}
['fS', 'fA', 'fK'].forEach((id) => { $(id).addEventListener('input', renderFad); });

renderCharpy(); renderK(); renderParis(); renderFad();

mountQuiz($('quiz'), [
  {
    q: 'Baja yang diuji Charpy pada −20 °C dengan hasil 27 J dipakai di struktur yang suhunya bisa turun ke −35 °C. Kesimpulan yang tepat...',
    options: ['Aman, karena lulus uji 27 J', 'Tidak dijamin: suhu desain lebih rendah dari suhu uji, jadi pilih kualitas yang diuji pada suhu itu atau lebih rendah', 'Aman bila pelatnya tebal'],
    answer: 1,
    why: 'Energi 27 J hanya terjamin pada suhu uji. Di bawahnya baja bisa masuk zona transisi dan menjadi getas. Pelat yang lebih tebal justru menambah pengekangan dan risiko patah getas.',
  },
  {
    q: 'Retak lurus 5 mm pada pelat bertegangan 200 MPa (Y = 1). K-nya sekitar...',
    options: ['6 MPa√m', '25 MPa√m', '250 MPa√m'],
    answer: 1,
    why: 'K = Y·σ·√(π·a) = 200 · √(π · 0,005) ≈ 25 MPa√m.',
  },
  {
    q: 'Ketangguhan baja dua kali lebih besar (tegangan dan bentuk retak sama). Ukuran retak kritis menjadi...',
    options: ['Dua kali', 'Empat kali', 'Tetap'],
    answer: 1,
    why: 'a_c = (1/π)(Kmat/(Y·σ))² sebanding dengan Kmat². Ketangguhan dua kali memberi retak kritis empat kali. Itulah nilai memilih baja tangguh pada suhu rendah.',
  },
  {
    q: 'Pada perambatan retak lelah (Paris, m = 3), rentang tegangan diperkecil setengahnya. Umur propagasi menjadi sekitar...',
    options: ['2 kali', '4 kali', '8 kali'],
    answer: 2,
    why: 'N sebanding dengan Δσ⁻³, jadi setengah rentang berarti umur 2³ = 8 kali lebih panjang.',
  },
  {
    q: 'Pada umur propagasi retak lelah, bagian terbesar waktu terpakai saat retak...',
    options: ['Masih kecil', 'Sudah besar mendekati kritis', 'Dibagi merata sepanjang pertumbuhan'],
    answer: 0,
    why: 'Laju tumbuh meningkat dengan ukuran retak (ΔK naik dengan √a), jadi retak berjalan sangat lambat saat kecil dan cepat saat besar. Karena itu ukuran cacat awal yang terdeteksi menentukan interval inspeksi.',
  },
  {
    q: 'Titik penilaian cacat jatuh di luar kurva FAD pada Lr = 1,3 (di atas Lr maks). Artinya...',
    options: ['Retak pasti merambat getas', 'Penampang diperkirakan runtuh plastis, apa pun ketangguhannya', 'Hasil tidak valid dan boleh diabaikan'],
    answer: 1,
    why: 'Lr di atas batas maksimum berarti tegangan melewati kemampuan penampang sebagai kegagalan plastis. FAD menggabungkan dua moda: patah (Kr) dan runtuh plastis (Lr).',
  },
]);
