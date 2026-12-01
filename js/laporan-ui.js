import { generateP1, judge, normalizeNim } from './tugas.js';
import { meshTable, convergence, missingItems, parseNum, wordCount } from './laporan.js';
import { $, fmt } from './ui.js';

const NS = 'http://www.w3.org/2000/svg';
const el = (name, attrs = {}) => {
  const e = document.createElementNS(NS, name);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  return e;
};

const nimInput = $('nim');
let task = null;
let fields = {};
let storeKey = '';

const safe = {
  get(k) { try { return localStorage.getItem(k); } catch (_) { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch (_) { /* abaikan */ } },
};

/* ---------- Pembuat input ---------- */
const inp = (name, label, opts = {}) => `<div class="ctl"><label for="f_${name}">${label}</label>
  <input id="f_${name}" data-f="${name}" type="${opts.type || 'text'}" ${opts.ph ? `placeholder="${opts.ph}"` : ''} autocomplete="off"></div>`;
const area = (name, label, hint, minWords) => `<div class="ctl wide"><label for="f_${name}">${label}</label>
  ${hint ? `<small>${hint}</small>` : ''}
  <textarea id="f_${name}" data-f="${name}" rows="4"></textarea>
  ${minWords ? `<small class="wc noprint" data-wc="${name}" data-min="${minWords}"></small>` : ''}</div>`;
const num = (name, label, unit) => `<div class="ctl"><label for="f_${name}">${label} <output>${unit}</output></label>
  <input id="f_${name}" data-f="${name}" type="text" inputmode="decimal" autocomplete="off" placeholder="angka"></div>`;

/* ---------- Bagian-bagian laporan ---------- */
function buildSections(t) {
  const row = (name, a, b, unit) => `<tr><td>${name}</td><td>${a}</td><td>${b}</td><td>${unit}</td></tr>`;

  $('secIdent').innerHTML = `
    <h2 style="margin-top:0">Identitas</h2>
    <div class="controls">
      ${inp('nama', 'Nama lengkap')}
      ${inp('kelas', 'Kelas')}
      ${inp('tanggal', 'Tanggal praktikum', { type: 'date' })}
      ${inp('asisten', 'Dosen atau asisten')}
    </div>
    <p>NIM: <b>${t.nim}</b></p>`;

  $('secData').innerHTML = `
    <h2 style="margin-top:0">1. Tujuan dan data</h2>
    <p><b>Tujuan.</b> Menghitung reaksi tumpuan, tegangan lentur maksimum, dan lendutan maksimum balok baja sederhana dengan hitungan tangan dan dengan FEM statis di SolidWorks, lalu membandingkan hasilnya dan menjelaskan selisihnya.</p>
    <p>Balok baja penampang persegi panjang di atas dua tumpuan (sendi dan rol). Modulus elastisitas E = ${fmt(t.E, 0)} MPa.</p>
    <div class="tablewrap"><table class="map">
      <thead><tr><th>Data</th><th>Kasus A: beban titik</th><th>Kasus B: beban merata</th><th>Satuan</th></tr></thead>
      <tbody>
        ${row('Lebar b', t.A.b, t.B.b, 'mm')}
        ${row('Tinggi h', t.A.h, t.B.h, 'mm')}
        ${row('Bentang L', fmt(t.A.L, 0), fmt(t.B.L, 0), 'mm')}
        ${row('Beban', `P = ${fmt(t.A.load, 0)}`, `w = ${fmt(t.B.load, 0)}`, 'N (A), N/mm (B)')}
      </tbody></table></div>`;

  $('secHand').innerHTML = `
    <h2 style="margin-top:0">2. Hitungan tangan</h2>
    ${area('hand-A', 'Kasus A: langkah hitung', 'Tulis tiap langkah dengan satuan: I, W, M maksimum, σ, δ, dan reaksi. Boleh dengan foto tulisan tangan yang dilampirkan di bagian lampiran, tetapi ringkas rumus dan angka kuncinya di sini.', 25)}
    ${area('hand-B', 'Kasus B: langkah hitung', '', 25)}`;

  $('secSetup').innerHTML = `
    <h2 style="margin-top:0">3. Set-up SolidWorks Simulation</h2>
    <div class="controls">
      ${inp('sw-versi', 'Versi SolidWorks')}
      ${inp('sw-material', 'Material dan E yang dipakai', { ph: 'mis. Plain Carbon Steel, E = 210000 MPa' })}
      <div class="ctl"><label for="f_sw-mesh">Jenis mesh</label>
        <select id="f_sw-mesh" data-f="sw-mesh"><option value="">Pilih…</option><option>Mesh standar</option><option>Berbasis kelengkungan</option><option>Berbasis campuran</option></select></div>
      <div class="ctl"><label for="f_sw-kualitas">Kualitas elemen</label>
        <select id="f_sw-kualitas" data-f="sw-kualitas"><option value="">Pilih…</option><option>Draft</option><option>High</option></select></div>
    </div>
    ${area('sw-tumpuan', 'Tumpuan dan beban', 'Jelaskan bagaimana tumpuan sendi, tumpuan rol, dan beban diterapkan, serta pada bagian model yang mana.', 15)}`;

  $('secResult').innerHTML = `
    <h2 style="margin-top:0">4. Hasil dan verifikasi</h2>
    <p>Isi angka hitungan tangan dan angka SolidWorks. Kunci dan selisih muncul otomatis. Tabel mesh dipakai untuk menunjukkan bahwa hasil SolidWorks sudah konvergen.</p>
    ${caseBlock('A', 'Kasus A: beban titik di tengah bentang')}
    ${caseBlock('B', 'Kasus B: beban merata')}`;

  $('secAnalysis').innerHTML = `
    <h2 style="margin-top:0">5. Analisis</h2>
    ${area('an-1', '1. Selisih hitungan tangan, SolidWorks, dan kunci', 'Berapa selisih (%) tiap besaran? Mana yang terbesar, dan apa penyebabnya?', 40)}
    ${area('an-2', '2. Pengaruh kehalusan mesh', 'Apa yang terjadi pada lendutan dan tegangan saat mesh diperhalus? Rujuk tabel mesh dan grafiknya.', 40)}
    ${area('an-3', '3. Letak tegangan maksimum', 'Di mana tegangan maksimum pada kontur von Mises, dan mengapa bisa berbeda dari σ = M/W?', 30)}
    ${area('an-4', '4. Kaitan dengan sambungan las', 'Jika balok ini dibuat dari pelat yang dilas, bagian mana yang paling perlu diperhatikan, dan mengapa?', 30)}
    ${area('an-5', 'Kesimpulan', '', 30)}`;

  $('secAttach').innerHTML = `
    <h2 style="margin-top:0">6. Lampiran gambar</h2>
    <p class="noprint">Tempelkan tangkapan layar model, mesh, kontur tegangan, dan kontur perpindahan. Gambar tidak ikut tersimpan otomatis, jadi tambahkan sebelum mencetak.</p>
    <input class="noprint" id="files" type="file" accept="image/*" multiple>
    <div id="figs"></div>`;

  const ck = (n, text) => `<label class="check"><input type="checkbox" data-f="ck-${n}"> ${text}</label>`;
  $('secCheck').innerHTML = `
    <h2 style="margin-top:0">Pernyataan sebelum mencetak</h2>
    ${ck(1, 'Langkah hitungan tangan saya tulis sendiri.')}
    ${ck(2, 'Angka SolidWorks berasal dari model yang saya buat sendiri.')}
    ${ck(3, 'Tangkapan layar model, kontur tegangan, dan kontur perpindahan sudah dilampirkan.')}
    ${ck(4, 'Saya memahami isi laporan ini dan bisa menjelaskannya bila ditanya.')}`;
}

function caseBlock(tag, title) {
  const rows = [1, 2, 3, 4, 5].map((i) => `<tr>
      <td><input data-f="${tag}-m${i}-size" type="text" inputmode="decimal" placeholder="mm" aria-label="Ukuran elemen ${i}"></td>
      <td><input data-f="${tag}-m${i}-delta" type="text" inputmode="decimal" placeholder="mm" aria-label="Lendutan ${i}"></td>
      <td><input data-f="${tag}-m${i}-sigma" type="text" inputmode="decimal" placeholder="MPa" aria-label="Tegangan ${i}"></td>
      <td id="${tag}-m${i}-out">–</td></tr>`).join('');
  return `<h3>${title}</h3>
    <div class="grid two">
      <div><p><b>Hitungan tangan</b></p>
        ${num(`${tag}-hR`, 'Reaksi tumpuan', 'N')}${num(`${tag}-hS`, 'Tegangan lentur maks σ', 'MPa')}${num(`${tag}-hD`, 'Lendutan maks δ', 'mm')}</div>
      <div><p><b>SolidWorks (mesh terhalus)</b></p>
        ${num(`${tag}-sR`, 'Reaksi tumpuan', 'N')}${num(`${tag}-sS`, 'Tegangan lentur maks σ', 'MPa')}${num(`${tag}-sD`, 'Lendutan maks δ', 'mm')}</div>
    </div>
    <div class="tablewrap" id="res-${tag}"></div>
    <h3>Uji kehalusan mesh (${tag})</h3>
    <p class="noprint" style="font-size:14px;color:var(--muted)">Jalankan study yang sama dengan 3 sampai 5 ukuran elemen, dari kasar ke halus. Isi minimal tiga baris.</p>
    <div class="tablewrap"><table class="map">
      <thead><tr><th>Ukuran elemen (mm)</th><th>δ maks (mm)</th><th>σ (MPa)</th><th>Selisih terhadap kunci</th></tr></thead>
      <tbody>${rows}</tbody></table></div>
    <p id="conv-${tag}" role="status"></p>
    <svg id="chart-${tag}" class="plot" viewBox="0 0 360 178" role="img" aria-label="Selisih lendutan terhadap kunci menurut ukuran elemen" style="max-width:460px"></svg>`;
}

/* ---------- Perhitungan turunan ---------- */
const ICON = { ok: '✓', salah: '✗', periksa: '!', kosong: '' };

function updateCase(tag, key) {
  const specs = [
    { name: 'Reaksi tumpuan', key: key.R, unit: 'N', tol: 1, kind: 'R', h: `${tag}-hR`, s: `${tag}-sR`, d: 0 },
    { name: 'Tegangan lentur maks', key: key.sigma, unit: 'MPa', tol: 10, kind: 'sigma', h: `${tag}-hS`, s: `${tag}-sS`, d: 1 },
    { name: 'Lendutan maks', key: key.delta, unit: 'mm', tol: 5, kind: 'delta', h: `${tag}-hD`, s: `${tag}-sD`, d: 3 },
  ];
  const rows = specs.map((sp) => {
    const hv = parseNum(fields[sp.h]); const sv = parseNum(fields[sp.s]);
    const jh = judge(hv, sp.key, sp.tol, sp.kind); const js = judge(sv, sp.key, sp.tol, sp.kind);
    const cell = (v, j) => (j.status === 'kosong' ? '–' : `${fmt(v, sp.d)} <span class="badge ${j.status}">${ICON[j.status]} ${fmt(j.diff, 1)}%</span>`);
    return `<tr><td>${sp.name} (${sp.unit})</td><td><b>${fmt(sp.key, sp.d)}</b></td><td>${cell(hv, jh)}</td><td>${cell(sv, js)}</td></tr>`;
  }).join('');
  $(`res-${tag}`).innerHTML = `<table class="map"><thead><tr><th>Besaran</th><th>Kunci</th><th>Tangan (selisih)</th><th>SolidWorks (selisih)</th></tr></thead><tbody>${rows}</tbody></table>`;

  const mrows = [1, 2, 3, 4, 5].map((i) => ({ size: fields[`${tag}-m${i}-size`], delta: fields[`${tag}-m${i}-delta`], sigma: fields[`${tag}-m${i}-sigma`] }));
  mrows.forEach((r, idx) => {
    const d = parseNum(r.delta); const s = parseNum(r.sigma);
    const parts = [];
    if (d > 0) parts.push(`δ ${fmt(((d - key.delta) / key.delta) * 100, 1)}%`);
    if (s > 0) parts.push(`σ ${fmt(((s - key.sigma) / key.sigma) * 100, 1)}%`);
    $(`${tag}-m${idx + 1}-out`).textContent = parts.length ? parts.join(' · ') : '–';
  });
  const table = meshTable(mrows, key);
  const c = convergence(table, 2);
  const msg = $(`conv-${tag}`);
  if (c.status === 'kurang') msg.innerHTML = `<span style="color:var(--muted)">Isi minimal tiga ukuran elemen (baru ${c.n}) untuk menilai konvergensi.</span>`;
  else if (c.status === 'konvergen') msg.innerHTML = `<b style="color:var(--good)">Konvergen:</b> perubahan lendutan antara dua mesh terhalus hanya ${fmt(c.change, 2)}%. Hasil tidak lagi bergantung pada mesh.`;
  else msg.innerHTML = `<b style="color:var(--warn)">Belum konvergen:</b> lendutan masih berubah ${fmt(c.change, 2)}% antara dua mesh terhalus. Perhalus lagi. Catat: pada tegangan lokal yang berpusat di titik beban, hasilnya bisa terus naik (singularitas).`;
  drawChart(tag, table);
}

function drawChart(tag, table) {
  const svg = $(`chart-${tag}`);
  svg.innerHTML = '';
  const pts = table.filter((r) => r.dDelta !== null);
  const L = 44; const R = 340; const T = 14; const B = 140;
  const maxAbs = Math.max(10, ...pts.map((p) => Math.abs(p.dDelta))) * 1.15;
  const y = (v) => T + ((maxAbs - v) / (2 * maxAbs)) * (B - T);
  svg.appendChild(el('rect', { x: L, y: y(5), width: R - L, height: y(-5) - y(5), fill: 'var(--good)', opacity: 0.12 }));
  svg.appendChild(el('line', { x1: L, x2: R, y1: y(0), y2: y(0), class: 'axis' }));
  const txt = (x, yy, s, anchor = 'start') => { const t = el('text', { x, y: yy, 'text-anchor': anchor, class: 'muted' }); t.textContent = s; svg.appendChild(t); };
  txt(4, y(5) + 4, '+5%'); txt(4, y(-5) + 4, '−5%'); txt(4, y(0) + 4, '0');
  txt(L, 172, 'kasar', 'start'); txt(R, 172, 'halus', 'end');
  txt((L + R) / 2, 12, 'selisih lendutan terhadap kunci (%)', 'middle');
  if (!pts.length) return;
  const x = (i) => (pts.length === 1 ? (L + R) / 2 : L + 20 + (i * (R - L - 40)) / (pts.length - 1));
  svg.appendChild(el('polyline', { points: pts.map((p, i) => `${x(i)},${y(p.dDelta)}`).join(' '), fill: 'none', stroke: 'var(--accent)', 'stroke-width': 2 }));
  pts.forEach((p, i) => {
    svg.appendChild(el('circle', { cx: x(i), cy: y(p.dDelta), r: 4, fill: 'var(--accent)' }));
    txt(x(i), 154, `${fmt(p.size, 1)} mm`, 'middle');
  });
}

const REQUIRED = [
  { name: 'nama', label: 'Nama' }, { name: 'kelas', label: 'Kelas' }, { name: 'tanggal', label: 'Tanggal praktikum' },
  { name: 'hand-A', label: 'Langkah hitung kasus A', minWords: 25 }, { name: 'hand-B', label: 'Langkah hitung kasus B', minWords: 25 },
  { name: 'sw-versi', label: 'Versi SolidWorks' }, { name: 'sw-material', label: 'Material dan E' }, { name: 'sw-mesh', label: 'Jenis mesh' },
  { name: 'sw-tumpuan', label: 'Tumpuan dan beban', minWords: 15 },
  ...['A', 'B'].flatMap((t) => [
    { name: `${t}-hR`, label: `Kasus ${t}: reaksi (tangan)`, number: true }, { name: `${t}-hS`, label: `Kasus ${t}: σ (tangan)`, number: true }, { name: `${t}-hD`, label: `Kasus ${t}: δ (tangan)`, number: true },
    { name: `${t}-sR`, label: `Kasus ${t}: reaksi (SolidWorks)`, number: true }, { name: `${t}-sS`, label: `Kasus ${t}: σ (SolidWorks)`, number: true }, { name: `${t}-sD`, label: `Kasus ${t}: δ (SolidWorks)`, number: true },
  ]),
  { name: 'an-1', label: 'Analisis 1', minWords: 40 }, { name: 'an-2', label: 'Analisis 2', minWords: 40 },
  { name: 'an-3', label: 'Analisis 3', minWords: 30 }, { name: 'an-4', label: 'Analisis 4', minWords: 30 }, { name: 'an-5', label: 'Kesimpulan', minWords: 30 },
  { name: 'ck-1', label: 'Pernyataan 1', checkbox: true }, { name: 'ck-2', label: 'Pernyataan 2', checkbox: true },
  { name: 'ck-3', label: 'Pernyataan 3', checkbox: true }, { name: 'ck-4', label: 'Pernyataan 4', checkbox: true },
];

function updateProgress() {
  const missing = missingItems(fields, REQUIRED);
  const done = REQUIRED.length - missing.length;
  $('progress').innerHTML = `<b>Kelengkapan: ${done} dari ${REQUIRED.length} bagian.</b>
    <div class="bar" aria-hidden="true"><i style="width:${(done / REQUIRED.length) * 100}%"></i></div>
    ${missing.length ? `<details><summary>Yang belum terisi (${missing.length})</summary><ul>${missing.map((m) => `<li>${m}</li>`).join('')}</ul></details>` : '<span style="color:var(--good)">Lengkap. Siap dicetak.</span>'}`;
}

function updateCounters() {
  document.querySelectorAll('[data-wc]').forEach((s) => {
    const n = wordCount(fields[s.dataset.wc]);
    const min = +s.dataset.min;
    s.textContent = `${n} kata (disarankan minimal ${min})`;
    s.style.color = n >= min ? 'var(--good)' : 'var(--muted)';
  });
}

function autosize(t) { t.style.height = 'auto'; t.style.height = `${t.scrollHeight + 2}px`; }

function update() {
  updateCase('A', task.A.key);
  updateCase('B', task.B.key);
  updateCounters();
  updateProgress();
}

/* ---------- Pengikatan input dan penyimpanan ---------- */
function bind() {
  document.querySelectorAll('#report [data-f]').forEach((i) => {
    const name = i.dataset.f;
    if (i.type === 'checkbox') i.checked = !!fields[name];
    else if (fields[name] !== undefined) i.value = fields[name];
    if (i.tagName === 'TEXTAREA') autosize(i);
    i.addEventListener('input', () => {
      fields[name] = i.type === 'checkbox' ? i.checked : i.value;
      if (i.tagName === 'TEXTAREA') autosize(i);
      safe.set(storeKey, JSON.stringify(fields));
      update();
    });
  });
  $('files').addEventListener('change', (e) => {
    for (const f of e.target.files) {
      const fig = document.createElement('figure');
      const img = document.createElement('img');
      img.src = URL.createObjectURL(f);
      img.alt = f.name;
      const cap = document.createElement('input');
      cap.type = 'text'; cap.placeholder = 'Keterangan gambar'; cap.className = 'figcap';
      fig.append(img, cap);
      $('figs').appendChild(fig);
    }
    e.target.value = '';
  });
}

function show() {
  const nim = normalizeNim(nimInput.value);
  if (nim.length < 4) { $('report').hidden = true; task = null; return; }
  // Jangan bangun ulang jika NIM tidak berubah: membangun ulang saat fokus berpindah
  // (peristiwa change pada NIM) akan menghapus kolom yang baru diketuk mahasiswa.
  if (task && task.nim === nim && !$('report').hidden) return;
  safe.set('dkp:nim', nim);
  task = generateP1(nim);
  storeKey = `dkp:lap-p1:${nim}`;
  try { fields = JSON.parse(safe.get(storeKey) || '{}'); } catch (_) { fields = {}; }
  $('report').hidden = false;
  buildSections(task);
  bind();
  update();
  // ukuran textarea baru bisa dihitung setelah tampil
  document.querySelectorAll('#report textarea').forEach(autosize);
}

nimInput.addEventListener('input', show);
nimInput.addEventListener('change', show);
$('printBtn').addEventListener('click', () => window.print());
window.addEventListener('beforeprint', () => document.querySelectorAll('#report textarea').forEach(autosize));
nimInput.value = safe.get('dkp:nim') || '';
show();
