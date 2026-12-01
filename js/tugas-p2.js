import { generateP2, assessConvergent, assessSingular, cleanSeries, judgeP2, ktHole } from './tugas2.js';
import { normalizeNim } from './tugas.js';
import { $, fmt } from './ui.js';

const NS = 'http://www.w3.org/2000/svg';
const el = (name, attrs = {}) => {
  const e = document.createElementNS(NS, name);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  return e;
};
const parse = (v) => parseFloat(String(v ?? '').replace(',', '.'));

const nimInput = $('nim');
let task = null;
let fields = {};
let storeKey = '';
const safe = {
  get(k) { try { return localStorage.getItem(k); } catch (_) { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch (_) { /* abaikan */ } },
};

/* ---------- Pembuat tabel isian ---------- */
const cell = (name, ph, label) => `<input data-f="${name}" type="text" inputmode="decimal" autocomplete="off" placeholder="${ph}" aria-label="${label}">`;
const numField = (name, label, unit) => `<div class="ctl"><label for="f_${name}">${label} <output>${unit}</output></label>
  <input id="f_${name}" data-f="${name}" type="text" inputmode="decimal" autocomplete="off" placeholder="angka"></div>`;

function meshTable(tag, cols) {
  const rows = [1, 2, 3, 4, 5].map((i) => `<tr>${cols.map((c) => `<td>${cell(`${tag}-m${i}-${c.id}`, c.ph, `${c.label} baris ${i}`)}</td>`).join('')}<td id="${tag}-m${i}-diff">–</td></tr>`).join('');
  return `<div class="tablewrap"><table class="map"><thead><tr>${cols.map((c) => `<th>${c.label}</th>`).join('')}<th>Selisih terhadap kunci</th></tr></thead><tbody>${rows}</tbody></table></div>`;
}

/* ---------- Grafik ---------- */
function chart(svgId, series, key, unit, title, bandPct) {
  const svg = $(svgId);
  svg.innerHTML = '';
  const L = 46; const R = 346; const T = 22; const B = 150;
  const t = el('text', { x: (L + R) / 2, y: 12, 'text-anchor': 'middle', class: 'muted' });
  t.textContent = title;
  svg.appendChild(t);
  const vals = series.map((s) => s.value).concat(key ? [key] : []);
  if (!vals.length) return;
  const ymax = Math.max(...vals) * 1.18;
  const y = (v) => B - (v / ymax) * (B - T);
  const txt = (x, yy, s, anchor = 'start') => { const e = el('text', { x, y: yy, 'text-anchor': anchor, class: 'muted' }); e.textContent = s; svg.appendChild(e); };
  svg.appendChild(el('line', { x1: L, x2: L, y1: T, y2: B, class: 'axis' }));
  svg.appendChild(el('line', { x1: L, x2: R, y1: B, y2: B, class: 'axis' }));
  for (let i = 0; i <= 3; i++) { const v = (ymax * i) / 3; txt(L - 4, y(v) + 4, fmt(v, v < 10 ? 1 : 0), 'end'); }
  txt(4, (T + B) / 2, unit);
  if (key) {
    if (bandPct) svg.appendChild(el('rect', { x: L, y: y(key * (1 + bandPct / 100)), width: R - L, height: y(key * (1 - bandPct / 100)) - y(key * (1 + bandPct / 100)), fill: 'var(--good)', opacity: 0.13 }));
    svg.appendChild(el('line', { x1: L, x2: R, y1: y(key), y2: y(key), stroke: 'var(--good)', 'stroke-width': 1.8, 'stroke-dasharray': '6 4' }));
    txt(R, y(key) - 4, `kunci ${fmt(key, key < 10 ? 2 : 1)}`, 'end');
  }
  if (!series.length) return;
  const x = (i) => (series.length === 1 ? (L + R) / 2 : L + 20 + (i * (R - L - 40)) / (series.length - 1));
  svg.appendChild(el('polyline', { points: series.map((s, i) => `${x(i)},${y(s.value)}`).join(' '), fill: 'none', stroke: 'var(--accent)', 'stroke-width': 2 }));
  series.forEach((s, i) => {
    svg.appendChild(el('circle', { cx: x(i), cy: y(s.value), r: 4, fill: 'var(--accent)' }));
    txt(x(i), 166, `${fmt(s.size, 2)}`, 'middle');
  });
  txt(L, 184, 'kasar'); txt(R, 184, 'halus', 'end');
  txt((L + R) / 2, 184, 'ukuran elemen (mm)', 'middle');
}

/* ---------- Teks penilaian ---------- */
function convergentText(a, label) {
  const col = { konvergen: 'var(--good)', 'stabil-menyimpang': 'var(--bad)', 'dekat-belum-stabil': 'var(--warn)', belum: 'var(--warn)', kurang: 'var(--muted)' }[a.status];
  const t = {
    kurang: `Isi minimal tiga ukuran elemen untuk ${label} (baru ${a.n}).`,
    konvergen: `<b>${label}: konvergen ke kunci.</b> Selisih mesh terhalus ${fmt(a.lastDiff, 1)}% dan perubahan terakhir hanya ${fmt(a.change, 1)}%.`,
    'stabil-menyimpang': `<b>${label}: stabil tetapi menyimpang ${fmt(a.lastDiff, 1)}% dari kunci.</b> Perubahan antar mesh hanya ${fmt(a.change, 1)}%, jadi penyebabnya bukan mesh. Periksa model: dimensi, tumpuan, beban, atau titik baca.`,
    'dekat-belum-stabil': `<b>${label}: dekat kunci (${fmt(a.lastDiff, 1)}%) tetapi masih berubah ${fmt(a.change, 1)}%.</b> Perhalus satu tingkat lagi untuk memastikan.`,
    belum: `<b>${label}: belum konvergen.</b> Masih berubah ${fmt(a.change, 1)}% antara dua mesh terhalus. Perhalus lagi.`,
  }[a.status];
  return `<span style="color:${col}">${t}</span>`;
}
function singularText(a) {
  if (a.status === 'kurang') return `<span style="color:var(--muted)">Isi minimal tiga ukuran elemen untuk von Mises maksimum (baru ${a.n}).</span>`;
  if (a.status === 'singular') return `<span style="color:var(--bad)"><b>Von Mises maksimum: naik terus.</b> Dari mesh kasar ke halus bertambah ${fmt(a.total, 2)} kali dan tidak menuju batas. Ini tanda singularitas: jangan pakai angka ini untuk menilai kegagalan.</span>`;
  if (a.status === 'konvergen') return '<span style="color:var(--warn)"><b>Von Mises maksimum tampak stabil.</b> Pastikan beban benar-benar diterapkan pada satu titik atau garis kecil. Jika diterapkan pada muka yang lebar, singularitasnya hilang. Coba perkecil area beban.</span>';
  return '<span style="color:var(--warn)"><b>Pola von Mises maksimum belum jelas.</b> Naik-turun antar mesh bisa berarti mesh belum seragam di sekitar titik beban. Perhalus daerah itu secara konsisten.</span>';
}

const ICON = { ok: '✓', salah: '✗', periksa: '!', kosong: '' };
const badge = (v, j, d) => (j.status === 'kosong' ? '–' : `${fmt(v, d)} <span class="badge ${j.status}">${ICON[j.status]} ${fmt(j.diff, 1)}%</span>`);

/* ---------- Pembaruan turunan ---------- */
function rowsOf(tag, cols) {
  return [1, 2, 3, 4, 5].map((i) => {
    const o = { size: fields[`${tag}-m${i}-size`] };
    cols.forEach((c) => { o[c] = fields[`${tag}-m${i}-${c}`]; });
    return o;
  });
}

function update() {
  const A = task.A.key;
  // hitungan tangan A
  const specs = [
    { name: 'Rasio r = d / W', key: A.ratio, f: 'A-hR', tol: 1, d: 3 },
    { name: 'Kt (penampang bersih)', key: A.Kt, f: 'A-hKt', tol: 2, d: 3 },
    { name: 'σnet (MPa)', key: A.sigmaNet, f: 'A-hNet', tol: 1, d: 2 },
    { name: 'σmaks (MPa)', key: A.sigmaMax, f: 'A-hMax', tol: 3, d: 1 },
  ];
  const hrows = specs.map((sp) => {
    const v = parse(fields[sp.f]);
    const j = judgeP2(v, sp.key, sp.tol, 'hole-hand');
    return `<tr><td>${sp.name}</td><td><b>${fmt(sp.key, sp.d)}</b></td><td>${badge(v, j, sp.d)}</td></tr>${j.msg && j.status !== 'ok' && j.status !== 'kosong' ? `<tr class="hint"><td></td><td colspan="2">${j.msg}</td></tr>` : ''}`;
  }).join('');
  $('handOut').innerHTML = `<table class="map"><thead><tr><th>Besaran</th><th>Kunci</th><th>Hitunganmu (selisih)</th></tr></thead><tbody>${hrows}</tbody></table>`;

  // kasus A: deret konvergen
  const sA = rowsOf('A', ['val']).map((r) => ({ size: r.size, value: r.val }));
  const aA = assessConvergent(sA, A.sigmaMax, 8, 3);
  $('msgA').innerHTML = convergentText(aA, 'σmaks di tepi lubang');
  for (let i = 1; i <= 5; i++) {
    const v = parse(fields[`A-m${i}-val`]);
    const j = judgeP2(v, A.sigmaMax, 8, 'hole-fem');
    $(`A-m${i}-diff`).innerHTML = j.status === 'kosong' ? '–' : `<span class="badge ${j.status}">${ICON[j.status]} ${fmt(j.diff, 1)}%</span>`;
  }
  chart('chartA', cleanSeries(sA), A.sigmaMax, 'MPa', 'σmaks di tepi lubang', 8);

  // kasus B
  const B = task.B.key;
  const sB1 = rowsOf('B', ['sb']).map((r) => ({ size: r.size, value: r.sb }));
  const sB2 = rowsOf('B', ['sv']).map((r) => ({ size: r.size, value: r.sv }));
  const sB3 = rowsOf('B', ['d']).map((r) => ({ size: r.size, value: r.d }));
  $('msgB1').innerHTML = convergentText(assessConvergent(sB1, B.sigma, 10, 3), 'σ serat bawah tengah bentang');
  $('msgB2').innerHTML = singularText(assessSingular(sB2));
  $('msgB3').innerHTML = convergentText(assessConvergent(sB3, B.delta, 5, 3), 'Lendutan maksimum');
  for (let i = 1; i <= 5; i++) {
    const parts = [];
    const sb = parse(fields[`B-m${i}-sb`]); const d = parse(fields[`B-m${i}-d`]);
    if (sb > 0) parts.push(`σ bawah ${fmt(((sb - B.sigma) / B.sigma) * 100, 1)}%`);
    if (d > 0) parts.push(`δ ${fmt(((d - B.delta) / B.delta) * 100, 1)}%`);
    $(`B-m${i}-diff`).textContent = parts.length ? parts.join(' · ') : '–';
  }
  chart('chartB1', cleanSeries(sB1), B.sigma, 'MPa', 'σ bawah tengah bentang', 10);
  chart('chartB2', cleanSeries(sB2), null, 'MPa', 'von Mises maksimum (di titik beban)');
}

/* ---------- Pengikatan dan penyimpanan ---------- */
function bind() {
  document.querySelectorAll('#task [data-f]').forEach((i) => {
    const name = i.dataset.f;
    if (fields[name] !== undefined) i.value = fields[name];
    i.addEventListener('input', () => {
      fields[name] = i.value;
      safe.set(storeKey, JSON.stringify(fields));
      update();
    });
  });
}

function show() {
  const nim = normalizeNim(nimInput.value);
  if (nim.length < 4) { $('task').hidden = true; task = null; return; }
  // Jangan bangun ulang jika NIM tidak berubah (peristiwa change saat fokus berpindah menghapus kolom yang baru diketuk).
  if (task && task.nim === nim && !$('task').hidden) return;
  safe.set('dkp:nim', nim);
  task = generateP2(nim);
  storeKey = `dkp:p2:${nim}`;
  try { fields = JSON.parse(safe.get(storeKey) || '{}'); } catch (_) { fields = {}; }
  $('task').hidden = false;
  $('nimShow').textContent = nim;
  const A = task.A; const B = task.B;
  const row = (k, v, u) => `<tr><td>${k}</td><td>${v}</td><td>${u}</td></tr>`;
  $('dataA').innerHTML = `<thead><tr><th>Data</th><th>Nilai</th><th>Satuan</th></tr></thead><tbody>
    ${row('Lebar W', fmt(A.W, 0), 'mm')}${row('Diameter lubang d', fmt(A.d, 0), 'mm')}${row('Tebal t', fmt(A.t, 0), 'mm')}${row('Panjang L', fmt(A.L, 0), 'mm')}${row('Gaya tarik F', fmt(A.F, 0), 'N')}</tbody>`;
  $('dataB').innerHTML = `<thead><tr><th>Data</th><th>Nilai</th><th>Satuan</th></tr></thead><tbody>
    ${row('Lebar b', fmt(B.b, 0), 'mm')}${row('Tinggi h', fmt(B.h, 0), 'mm')}${row('Bentang L', fmt(B.L, 0), 'mm')}${row('Beban titik P', fmt(B.P, 0), 'N')}</tbody>`;
  $('sizes').innerHTML = `<div class="grid two">
    <div class="stat"><div class="k">Ukuran elemen disarankan, kasus A (di tepi lubang)</div><div class="v" style="font-size:1rem">${task.sizesA.map((s) => fmt(s, 2)).join(' → ')} mm</div><div class="u">kasar → halus = d/2, d/4, d/8, d/16</div></div>
    <div class="stat"><div class="k">Ukuran elemen disarankan, kasus B (sekitar titik beban dan tengah bentang)</div><div class="v" style="font-size:1rem">${task.sizesB.map((s) => fmt(s, 2)).join(' → ')} mm</div><div class="u">kasar → halus = h/2, h/4, h/8, h/16</div></div></div>`;
  $('handA').innerHTML = numField('A-hR', 'Rasio r = d / W', '') + numField('A-hKt', 'Kt (penampang bersih)', '') + numField('A-hNet', 'σnet', 'MPa') + numField('A-hMax', 'σmaks = Kt · σnet', 'MPa');
  $('meshA').innerHTML = meshTable('A', [{ id: 'size', ph: 'mm', label: 'Ukuran elemen (mm)' }, { id: 'val', ph: 'MPa', label: 'σmaks von Mises (MPa)' }]);
  $('meshB').innerHTML = meshTable('B', [{ id: 'size', ph: 'mm', label: 'Ukuran elemen (mm)' }, { id: 'sb', ph: 'MPa', label: 'σ bawah tengah (MPa)' }, { id: 'sv', ph: 'MPa', label: 'von Mises maks (MPa)' }, { id: 'd', ph: 'mm', label: 'Lendutan maks (mm)' }]);
  bind();
  update();
}

nimInput.addEventListener('input', show);
nimInput.addEventListener('change', show);
nimInput.value = safe.get('dkp:nim') || '';
show();
// agar Kt yang dipakai jelas bagi pembaca kode
void ktHole;
