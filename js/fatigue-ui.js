import { stressParams, cyclesToFailure, allowableRange, fatigueLimit, miner, equivalentRange, classStrengthGain, classLifeGain, lifeRatio, yearsFromCycles, FAT_PRESETS, N_REF, N_KNEE } from './fatigue.js';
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
  const mant = x / 10 ** e;
  return Math.abs(mant - 1) < 1e-9 ? `10${sup}` : `${fmt(mant, 2)}×10${sup}`;
};

/* ---------- 1. Siklus beban ---------- */
function renderCycle() {
  let max = +$('sMax').value; let min = +$('sMin').value;
  if (min > max) { min = max; $('sMin').value = String(min); }
  $('sMaxo').textContent = `${fmt(max, 0)} MPa`; $('sMino').textContent = `${fmt(min, 0)} MPa`;
  const p = stressParams(max, min);
  const svg = $('svgCycle');
  svg.innerHTML = '';
  const g = el('g');
  svg.appendChild(g);
  const L = 46; const R = 330; const T = 16; const B = 176; // R: tepi kanan kurva; panah Δσ dan labelnya di margin kanan
  const lo = Math.min(-100, min - 20); const hi = Math.max(300, max + 20);
  const Y = (v) => B - ((v - lo) / (hi - lo)) * (B - T);
  g.appendChild(el('line', { x1: L, x2: R, y1: Y(0), y2: Y(0), class: 'axis' }));
  g.appendChild(el('line', { x1: L, x2: L, y1: T, y2: B, class: 'axis' }));
  g.appendChild(el('text', { x: L - 4, y: Y(0) + 4, 'text-anchor': 'end', class: 'muted' }, '0'));
  const pts = [];
  for (let i = 0; i <= 160; i++) { const t = (i / 160) * 4 * Math.PI; pts.push(`${(L + (i / 160) * (R - L)).toFixed(1)},${Y(p.mean + p.amp * Math.sin(t)).toFixed(1)}`); }
  g.appendChild(el('polyline', { points: pts.join(' '), fill: 'none', stroke: 'var(--accent)', 'stroke-width': 2.5 }));
  for (const [v, lab, c] of [[max, `σmaks ${fmt(max, 0)}`, 'var(--bad)'], [min, `σmin ${fmt(min, 0)}`, 'var(--blue)']]) {
    g.appendChild(el('line', { x1: L, x2: R, y1: Y(v), y2: Y(v), stroke: c, 'stroke-dasharray': '5 4' }));
    g.appendChild(el('text', { x: R, y: Y(v) - 4, 'text-anchor': 'end', fill: c, 'font-weight': 700 }, lab));
  }
  // rentang sebagai panah vertikal di kanan
  g.appendChild(el('line', { x1: R + 14, x2: R + 14, y1: Y(max), y2: Y(min), stroke: 'var(--text)', 'stroke-width': 2 }));
  g.appendChild(el('line', { x1: R + 9, x2: R + 19, y1: Y(max), y2: Y(max), stroke: 'var(--text)', 'stroke-width': 2 }));
  g.appendChild(el('line', { x1: R + 9, x2: R + 19, y1: Y(min), y2: Y(min), stroke: 'var(--text)', 'stroke-width': 2 }));
  g.appendChild(el('text', { x: R + 24, y: (Y(max) + Y(min)) / 2 + 4, 'font-weight': 700 }, `Δσ = ${fmt(p.range, 0)}`));
  g.appendChild(el('text', { x: (L + R) / 2, y: B + 18, 'text-anchor': 'middle', class: 'muted' }, 'waktu (dua siklus)'));
  $('cycRes').innerHTML = [
    ['Rentang Δσ = σmaks − σmin', fmt(p.range, 0), 'MPa (yang menentukan pada las)'],
    ['Rata-rata σm', fmt(p.mean, 0), 'MPa'],
    ['Amplitudo σa = Δσ/2', fmt(p.amp, 0), 'MPa'],
    ['Rasio R = σmin/σmaks', Number.isFinite(p.R) ? fmt(p.R, 2) : '–', 'tidak menentukan pada las apa adanya'],
  ].map(stat).join('');
}
['sMax', 'sMin'].forEach((id) => $(id).addEventListener('input', renderCycle));

/* ---------- 2. Kurva S-N ---------- */
$('fPre').innerHTML = FAT_PRESETS.map((p) => `<option value="${p.id}">${p.nama} (FAT ${p.fat})</option>`).join('') + '<option value="custom">Kelas lain (geser FAT)</option>';
$('fPre').value = 'good';
$('fPre').addEventListener('change', () => {
  const p = FAT_PRESETS.find((x) => x.id === $('fPre').value);
  if (p) $('fFat').value = String(p.fat);
  renderSN();
});

function renderSN() {
  const FAT = +$('fFat').value; const range = +$('fRange').value; const perDay = +$('fDay').value;
  const preset = FAT_PRESETS.find((p) => p.fat === FAT);
  if (!preset && $('fPre').value !== 'custom') $('fPre').value = 'custom';
  if (preset && $('fPre').value === 'custom') $('fPre').value = preset.id;
  $('fFato').textContent = `${fmt(FAT, 0)}`; $('fRangeo').textContent = `${fmt(range, 0)} MPa`; $('fDayo').textContent = `${fmt(perDay, 0)}`;
  const N = cyclesToFailure(FAT, range);
  const lim = fatigueLimit(FAT);
  const years = yearsFromCycles(N, perDay);

  const svg = $('svgSN');
  svg.innerHTML = '';
  const g = el('g');
  svg.appendChild(g);
  const L = 56; const R = 420; const T = 18; const B = 236;
  const x0 = Math.log10(1e4); const x1 = Math.log10(1e8);
  const y0 = Math.log10(20); const y1 = Math.log10(800);
  const X = (n) => L + ((Math.log10(n) - x0) / (x1 - x0)) * (R - L);
  const Y = (s) => B - ((Math.log10(s) - y0) / (y1 - y0)) * (B - T);
  for (const n of [1e4, 1e5, 1e6, 1e7, 1e8]) {
    g.appendChild(el('line', { x1: X(n), x2: X(n), y1: T, y2: B, class: 'grid' }));
    g.appendChild(el('text', { x: X(n), y: B + 15, 'text-anchor': 'middle', class: 'muted' }, sci(n)));
  }
  for (const s of [20, 50, 100, 200, 500]) {
    g.appendChild(el('line', { x1: L, x2: R, y1: Y(s), y2: Y(s), class: 'grid' }));
    g.appendChild(el('text', { x: L - 4, y: Y(s) + 4, 'text-anchor': 'end', class: 'muted' }, String(s)));
  }
  g.appendChild(el('line', { x1: L, x2: L, y1: T, y2: B, class: 'axis' }));
  g.appendChild(el('line', { x1: L, x2: R, y1: B, y2: B, class: 'axis' }));
  g.appendChild(el('text', { x: (L + R) / 2, y: B + 32, 'text-anchor': 'middle', class: 'muted' }, 'jumlah siklus sampai gagal N (skala log)'));
  g.appendChild(el('text', { x: 12, y: (T + B) / 2, 'text-anchor': 'middle', class: 'muted', transform: `rotate(-90 12 ${(T + B) / 2})` }, 'rentang tegangan Δσ, MPa (skala log)'));
  // garis S-N sampai titik lutut, lalu garis putus-putus batas lelah
  const pts = [];
  for (let e = 4; e <= 7.0001; e += 0.05) { const n = 10 ** e; pts.push(`${X(n).toFixed(1)},${Y(allowableRange(FAT, n)).toFixed(1)}`); }
  g.appendChild(el('polyline', { points: pts.join(' '), fill: 'none', stroke: 'var(--accent)', 'stroke-width': 2.6 }));
  g.appendChild(el('line', { x1: X(N_KNEE), x2: X(1e8), y1: Y(lim), y2: Y(lim), stroke: 'var(--accent)', 'stroke-width': 2, 'stroke-dasharray': '6 4' }));
  g.appendChild(el('text', { x: X(1e8) - 2, y: Y(lim) - 6, 'text-anchor': 'end', fill: 'var(--accent)' }, `batas lelah ${fmt(lim, 0)}`));
  // titik acuan FAT pada 2 juta siklus
  g.appendChild(el('circle', { cx: X(N_REF), cy: Y(FAT), r: 4, fill: 'var(--text)' }));
  g.appendChild(el('text', { x: X(N_REF) + 8, y: Y(FAT) + 16, 'font-weight': 700 }, `FAT ${fmt(FAT, 0)} pada 2×10⁶`));
  // titik kerja
  const nPlot = Math.min(Math.max(N, 1e4), 1e8);
  g.appendChild(el('line', { x1: L, x2: X(nPlot), y1: Y(range), y2: Y(range), stroke: 'var(--blue)', 'stroke-dasharray': '3 3' }));
  g.appendChild(el('line', { x1: X(nPlot), x2: X(nPlot), y1: Y(range), y2: B, stroke: 'var(--blue)', 'stroke-dasharray': '3 3' }));
  g.appendChild(el('circle', { cx: X(nPlot), cy: Y(range), r: 6, fill: 'var(--blue)', stroke: 'var(--bg)', 'stroke-width': 2 }));
  g.appendChild(el('text', { x: X(nPlot) - 8, y: Y(range) - 9, 'text-anchor': 'end', fill: 'var(--blue)', 'font-weight': 700 }, `Δσ ${fmt(range, 0)}`));

  $('snRes').innerHTML = [
    ['Umur N', sci(N), 'siklus pada Δσ ini'],
    ['Setara waktu', years < 100 ? fmt(years, 1) : '> 100', `tahun pada ${fmt(perDay, 0)} siklus/hari`],
    ['Δσ izin untuk 2×10⁶ siklus', fmt(allowableRange(FAT, N_REF), 0), 'MPa (= FAT)'],
    ['Batas lelah (10⁷ siklus)', fmt(lim, 0), 'MPa, amplitudo konstan'],
  ].map(stat).join('');
  $('snMsg').innerHTML = range <= lim
    ? `Δσ ${fmt(range, 0)} MPa berada <b style="color:var(--good)">di bawah batas lelah</b> ${fmt(lim, 0)} MPa. Pada beban amplitudo konstan ini umurnya sangat panjang. Jika ada siklus yang lebih besar di sela-selanya (amplitudo variabel), kerusakan tetap terjadi.`
    : N < 1e6
      ? `<span style="color:var(--bad)">Umur ${sci(N)} siklus (≈ ${fmt(years, 1)} tahun pada ${fmt(perDay, 0)} siklus/hari).</span> Detail ini tidak cukup awet pada rentang tegangan itu. Turunkan Δσ (perbesar penampang) atau naikkan kelas detail.`
      : `Umur ${sci(N)} siklus, sekitar <b>${years < 100 ? fmt(years, 1) : 'lebih dari 100'} tahun</b> pada ${fmt(perDay, 0)} siklus/hari.`;
  $('snSteps').innerHTML = [
    `<b>Umur dari kurva S-N.</b><span class="eq">N = 2·10⁶ · (FAT / Δσ)³ = 2·10⁶ · (${fmt(FAT, 0)} / ${fmt(range, 0)})³ = ${sci(N)} siklus</span>`,
    `<b>Δσ dua kali lebih besar</b> memperpendek umur 2³ = 8 kali. Coba geser Δσ.`,
    `<b>Batas lelah pada titik lutut</b> 10⁷ siklus.<span class="eq">Δσ_L = FAT · (2·10⁶ / 10⁷)^(1/3) = ${fmt(FAT, 0)} · 0,585 = ${fmt(lim, 1)} MPa</span>`,
    `<b>Waktu.</b><span class="eq">tahun = N / (siklus per hari · 365) = ${sci(N)} / (${fmt(perDay, 0)} · 365) = ${fmt(years, 2)} tahun</span>`,
  ].map((t) => `<li>${t}</li>`).join('');
}
['fFat', 'fRange', 'fDay'].forEach((id) => $(id).addEventListener('input', renderSN));

/* ---------- 3. Miner ---------- */
$('mPre').innerHTML = FAT_PRESETS.map((p) => `<option value="${p.fat}">${p.nama} (FAT ${p.fat})</option>`).join('');
$('mPre').value = '90';
const BLOCKS = [{ range: 150, n: 2e4 }, { range: 100, n: 2e5 }, { range: 60, n: 2e6 }];
$('mBody').innerHTML = BLOCKS.map((b, i) => `<tr>
  <td>${i + 1}</td>
  <td><input id="mR${i}" type="text" inputmode="decimal" value="${b.range}" aria-label="Rentang tegangan blok ${i + 1}"></td>
  <td><input id="mN${i}" type="text" inputmode="decimal" value="${b.n}" aria-label="Jumlah siklus blok ${i + 1}"></td>
  <td id="mNf${i}">–</td><td id="mD${i}">–</td></tr>`).join('');
const num = (v) => parseFloat(String(v).replace(',', '.'));

function renderMiner() {
  const FAT = +$('mPre').value;
  const blocks = BLOCKS.map((_, i) => ({ range: num($(`mR${i}`).value), n: num($(`mN${i}`).value) }));
  const valid = blocks.filter((b) => b.range > 0 && b.n > 0);
  const m = miner(blocks.map((b) => (b.range > 0 && b.n > 0 ? b : { range: 0, n: 0 })), FAT);
  m.rows.forEach((r, i) => {
    $(`mNf${i}`).textContent = r.range > 0 && r.n > 0 ? sci(r.N) : '–';
    $(`mD${i}`).textContent = r.range > 0 && r.n > 0 ? fmt(r.D, 3) : '–';
  });
  if (!valid.length) { $('mRes').innerHTML = ''; $('mMsg').textContent = 'Isi minimal satu blok dengan angka lebih dari nol.'; return; }
  const ntot = valid.reduce((s, b) => s + b.n, 0);
  const eq = equivalentRange(valid);
  const total = m.D;
  $('mRes').innerHTML = [
    ['Kerusakan total D = Σ n/N', fmt(total, 3), 'gagal diperkirakan pada D = 1'],
    ['Blok yang bisa diulang', total > 0 ? fmt(1 / total, 1) : '∞', 'kali sampai D = 1'],
    ['Rentang ekuivalen Δσeq', fmt(eq, 1), `MPa untuk ${sci(ntot)} siklus`],
  ].map(stat).join('');
  const share = m.rows.map((r) => (total > 0 ? (r.D / total) * 100 : 0));
  const top = share.indexOf(Math.max(...share));
  $('mBar').style.width = `${Math.min(total, 1.2) / 1.2 * 100}%`;
  $('mBar').style.background = total <= 0.5 ? 'var(--good)' : total <= 1 ? 'var(--warn)' : 'var(--bad)';
  $('mMsg').innerHTML = `${total > 1 ? '<span style="color:var(--bad)"><b>D melebihi 1.</b> Gagal diperkirakan sebelum satu blok selesai.</span>' : total > 0.5 ? `<b style="color:var(--warn)">D = ${fmt(total, 2)}.</b> Tidak ada cadangan berarti bila kode desain memakai batas D di bawah 1.` : `<b style="color:var(--good)">D = ${fmt(total, 2)}.</b>`} Blok ${top + 1} menyumbang ${fmt(share[top], 0)}% kerusakan, padahal ${fmt(((m.rows[top].n > 0 ? m.rows[top].n : 0) / ntot) * 100, 1)}% dari jumlah siklus.`;
}
$('mPre').addEventListener('change', renderMiner);
BLOCKS.forEach((_, i) => { $(`mR${i}`).addEventListener('input', renderMiner); $(`mN${i}`).addEventListener('input', renderMiner); });

/* ---------- 4. Perbandingan dan kenaikan kelas ---------- */
function renderCompare() {
  const range = +$('cRange').value;
  $('cRangeo').textContent = `${fmt(range, 0)} MPa`;
  const base = FAT_PRESETS.find((p) => p.id === 'mis');
  const rows = FAT_PRESETS.map((p) => {
    const N = cyclesToFailure(p.fat, range);
    return `<tr><td>${p.nama}</td><td>${p.fat}</td><td>${sci(N)}</td><td>${fmt(lifeRatio(p.fat, base.fat), 2)}×</td></tr>`;
  }).join('');
  $('cCmp').innerHTML = `<table class="map"><thead><tr><th>Detail (contoh)</th><th>FAT</th><th>Umur N pada Δσ ini</th><th>Dibanding FAT 80</th></tr></thead><tbody>${rows}</tbody></table>`;
  const k = +$('kCls').value;
  $('kClso').textContent = `+${k} kelas`;
  $('kRes').innerHTML = [
    ['Kekuatan lelah naik', `${fmt(classStrengthGain(k), 2)}×`, `tiap kelas ≈ 1,12×`],
    ['Umur naik pada tegangan sama', `${fmt(classLifeGain(k), 1)}×`, '(1,12)^(3·kelas)'],
  ].map(stat).join('');
}
$('cRange').addEventListener('input', renderCompare);
$('kCls').addEventListener('input', renderCompare);

renderCycle(); renderSN(); renderMiner(); renderCompare();

mountQuiz($('quiz'), [
  {
    q: 'Pada las apa adanya dengan tegangan sisa tarik mendekati luluh, besaran yang paling menentukan umur lelah adalah...',
    options: ['Tegangan maksimum σmaks saja', 'Rentang tegangan Δσ', 'Rasio R saja'],
    answer: 1,
    why: 'Tegangan sisa tarik sudah membuat tegangan rata-rata efektif tinggi, sehingga pengaruh tegangan rata-rata dan R kecil. Yang menentukan adalah rentang tegangan Δσ, maka kelas detail las dinyatakan dalam rentang tegangan.',
  },
  {
    q: 'Rentang tegangan pada sebuah sambungan las dijadikan dua kali lipat (m = 3). Umurnya menjadi...',
    options: ['Setengah', 'Seperempat', 'Seperdelapan'],
    answer: 2,
    why: 'N sebanding dengan Δσ⁻³, jadi dua kali rentang berarti 2³ = 8 kali lebih pendek. Karena itu menurunkan tegangan sedikit saja memperpanjang umur sangat banyak.',
  },
  {
    q: 'Kelas detail FAT 90 artinya...',
    options: ['Tegangan maksimum yang boleh adalah 90 MPa', 'Rentang tegangan karakteristik 90 MPa pada tepat 2 juta siklus', 'Umur sambungan 90 tahun'],
    answer: 1,
    why: 'FAT adalah rentang tegangan karakteristik pada 2·10⁶ siklus. Pada rentang tegangan lain, umur dihitung dengan N = 2·10⁶ · (FAT/Δσ)³.',
  },
  {
    q: 'Las tumpul apa adanya dengan simpangan sambungan ≤ 0,05·t (FAT 90) dibanding yang simpangannya ≤ 0,15·t (FAT 80), pada tegangan yang sama, umurnya...',
    options: ['Sama', 'Sekitar 1,4 kali lebih panjang', 'Sekitar 8 kali lebih panjang'],
    answer: 1,
    why: '(90/80)³ ≈ 1,42. Kualitas pembuatan, yaitu menjaga kesejajaran pelat, langsung menaikkan umur tanpa mengubah desain.',
  },
  {
    q: 'Aturan Miner memperkirakan kegagalan ketika...',
    options: ['Σ nᵢ/Nᵢ mencapai 1', 'Salah satu blok mencapai Nᵢ', 'Σ nᵢ mencapai 2×10⁶'],
    answer: 0,
    why: 'Kerusakan tiap blok nᵢ/Nᵢ dijumlahkan, dan gagal diperkirakan pada D = 1. Kode desain biasanya menambah faktor keamanan atau batas D di bawah 1.',
  },
  {
    q: 'Hasil FEM menunjukkan tegangan di ujung las tajam 400 MPa, dan nilainya terus naik saat mesh dihaluskan. Bolehkah angka itu dimasukkan ke kurva S-N kelas FAT?',
    options: ['Boleh, karena itu tegangan terbesar', 'Tidak, kelas FAT dipakai dengan tegangan nominal; tegangan di ujung las tajam bersifat singular', 'Boleh bila mesh sudah sangat halus'],
    answer: 1,
    why: 'Pada FEM linear, ujung las yang tajam menghasilkan tegangan yang tidak konvergen. Kelas FAT sudah memperhitungkan efek ujung las dan dipakai bersama tegangan nominal jauh dari las. Pendekatan hot-spot atau takik efektif memakai prosedur dan kurva sendiri.',
  },
]);
