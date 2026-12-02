import { generateP5, judgeLife, lifeFromAmp, FAT_WELD } from './tugas5.js';
import { assessConvergent, cleanSeries, judgeP2 } from './tugas2.js';
import { normalizeNim } from './tugas.js';
import { missingItems, parseNum, wordCount } from './laporan.js';
import { $, fmt } from './ui.js';
import { chart, convergentText, ICON } from './p2-bersama.js';

const nimInput = $('nim');
let task = null;
let fields = {};
let storeKey = '';
let imported = false;

const safe = {
  get(k) { try { return localStorage.getItem(k); } catch (_) { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch (_) { /* abaikan */ } },
};
const sci = (x) => (x >= 1e4 || x < 1e-2 ? x.toExponential(2).replace('.', ',') : fmt(x, 2));

const inp = (name, label, opts = {}) => `<div class="ctl"><label for="f_${name}">${label}</label>
  <input id="f_${name}" data-f="${name}" type="${opts.type || 'text'}" ${opts.ph ? `placeholder="${opts.ph}"` : ''} autocomplete="off"></div>`;
const area = (name, label, hint, minWords) => `<div class="ctl wide"><label for="f_${name}">${label}</label>
  ${hint ? `<small>${hint}</small>` : ''}
  <textarea id="f_${name}" data-f="${name}" rows="4"></textarea>
  ${minWords ? `<small class="wc noprint" data-wc="${name}" data-min="${minWords}"></small>` : ''}</div>`;
const num = (name, label, unit) => `<div class="ctl"><label for="f_${name}">${label} ${unit ? `<output>${unit}</output>` : ''}</label>
  <input id="f_${name}" data-f="${name}" type="text" inputmode="decimal" autocomplete="off" placeholder="angka"></div>`;
const cell = (name, ph, label) => `<input data-f="${name}" type="text" inputmode="decimal" autocomplete="off" placeholder="${ph}" aria-label="${label}">`;

function build(t) {
  const row = (k, v, u) => `<tr><td>${k}</td><td>${v}</td><td>${u}</td></tr>`;
  $('secIdent').innerHTML = `
    <h2 style="margin-top:0">Identitas</h2>
    <div class="controls">${inp('nama', 'Nama lengkap')}${inp('kelas', 'Kelas')}${inp('tanggal', 'Tanggal praktikum', { type: 'date' })}${inp('asisten', 'Dosen atau asisten')}</div>
    <p>NIM: <b>${t.nim}</b></p>`;
  $('secData').innerHTML = `
    <h2 style="margin-top:0">1. Tujuan dan data</h2>
    <p><b>Tujuan.</b> Memperkirakan umur lelah pelat berlubang dari Kt dan kurva S-N bahan, memeriksa seberapa jauh umur dari FEM bisa dipercaya (umur ∝ tegangan<sup>9</sup>, jadi selisih tegangan kecil mengubah umur banyak), dan membandingkannya dengan detail las tumpul apa adanya (kelas FAT ${FAT_WELD}, contoh).</p>
    <div class="tablewrap"><table class="map"><thead><tr><th>Data</th><th>Nilai</th><th>Satuan</th></tr></thead><tbody>
      ${row('Lebar W', fmt(t.W, 0), 'mm')}${row('Diameter lubang d', fmt(t.d, 0), 'mm')}${row('Tebal t', fmt(t.t, 0), 'mm')}${row('Amplitudo gaya F (R = −1)', fmt(t.F, 0), 'N')}
      ${row('S1000 (N = 10³)', fmt(t.S1000, 0), 'MPa')}${row('S1e6 (N = 10⁶)', fmt(t.S1e6, 0), 'MPa')}
    </tbody></table></div>`;
  $('secHand').innerHTML = `
    <h2 style="margin-top:0">2. Hitungan tangan</h2>
    ${area('hand', 'Langkah hitung', 'Tulis tiap langkah dengan satuan: r = d/W, Kt, σnet,a, σa,lokal, eksponen b, dan umur N dari rumus Basquin.', 25)}
    <div class="grid two">${num('hKt', 'Kt', '')}${num('hNet', 'σnet,a', 'MPa')}${num('hLoc', 'σa,lokal', 'MPa')}${num('hB', 'Eksponen b', '')}${num('hN', 'Umur N', 'siklus')}</div>
    <div class="tablewrap" id="outHand"></div>`;
  $('secSetup').innerHTML = `
    <h2 style="margin-top:0">3. Set-up SolidWorks Simulation</h2>
    <div class="controls">
      ${inp('sw-versi', 'Versi SolidWorks')}${inp('sw-material', 'Material dan E', { ph: 'mis. Plain Carbon Steel, E = 210000 MPa' })}
      <div class="ctl"><label for="f_sw-kualitas">Kualitas elemen</label>
        <select id="f_sw-kualitas" data-f="sw-kualitas"><option value="">Pilih…</option><option>Draft (orde satu)</option><option>High (orde dua)</option></select></div>
      ${inp('sw-sn', 'Kurva S-N yang dimasukkan', { ph: 'mis. Basquin dari dua titik di data' })}
    </div>
    ${area('sw-A', 'Studi statis dan fatigue', 'Jelaskan tumpuan, cara memberi gaya, Mesh Control di tepi lubang, event beban fatigue (fully reversed, R = −1), dan di titik mana kamu membaca tegangan dan umur.', 15)}`;
  const mrows = [1, 2, 3, 4, 5].map((i) => `<tr><td>${cell(`m${i}-size`, 'mm', `Ukuran elemen baris ${i}`)}</td><td>${cell(`m${i}-val`, 'MPa', `σ tepi lubang baris ${i}`)}</td><td id="m${i}-diff">–</td></tr>`).join('');
  $('secResult').innerHTML = `
    <h2 style="margin-top:0">4. Hasil dan verifikasi</h2>
    <p>Ukuran elemen disarankan di tepi lubang: <b>${t.sizes.map((s) => fmt(s, 2)).join(' → ')} mm</b>. Isi dari kasar ke halus, minimal tiga baris.</p>
    <div class="tablewrap"><table class="map"><thead><tr><th>Ukuran elemen (mm)</th><th>σ di tepi lubang (MPa)</th><th>Selisih terhadap kunci</th></tr></thead><tbody>${mrows}</tbody></table></div>
    <p id="msgM" role="status"></p>
    <svg id="chartM" class="plot" viewBox="0 0 360 190" role="img" aria-label="Tegangan di tepi lubang menurut ukuran elemen" style="max-width:460px"></svg>
    <h3>Umur dari FEM</h3>
    <div class="grid two">${num('nFem', 'Umur N dari SolidWorks (N_FEM)', 'siklus')}</div>
    <p id="msgL" role="status"></p>
    <h3>Perbandingan dengan las tumpul apa adanya (FAT ${FAT_WELD})</h3>
    <div class="grid two">${num('wW', `N las FAT ${FAT_WELD}`, 'siklus')}${num('wR', 'Rasio N lubang / N las', '')}</div>
    <div class="tablewrap" id="outWeld"></div>
    <div class="tablewrap" id="sum"></div>`;
  $('secAnalysis').innerHTML = `
    <h2 style="margin-top:0">5. Analisis</h2>
    ${area('an1', '1. Tegangan di tepi lubang', 'Bagaimana σ di tepi lubang berubah saat mesh dihaluskan, dan berapa selisihnya terhadap Kt · σnet? Apa dampaknya pada umur?', 40)}
    ${area('an2', '2. Umur hitungan tangan lawan FEM', 'Apakah N hitungan tangan dan N_FEM dalam pita faktor 3? Jelaskan penyebab selisih (mesh, titik baca, kurva S-N, pembulatan).', 40)}
    ${area('an3', '3. Kepekaan umur terhadap tegangan', 'Jika tegangan lokal naik 10%, berapa kali umur berubah? Apa artinya bagi ketelitian tegangan FEM yang dibutuhkan?', 30)}
    ${area('an4', '4. Pelat berlubang lawan las', 'Jelaskan rasio N lubang / N las yang kamu peroleh. Mengapa las apa adanya bisa sependek pelat berlubang, dan mengapa kurva S-N bahan tidak bisa dipakai untuk las?', 40)}
    ${area('an5', '5. Memperpanjang umur', 'Sebutkan dua cara memperpanjang umur detail las dan kaitannya dengan tegangan sisa dan bentuk ujung las.', 40)}
    ${area('an-ks', 'Kesimpulan', '', 30)}`;
  $('secAttach').innerHTML = `
    <h2 style="margin-top:0">6. Lampiran gambar</h2>
    <p class="noprint">Tempelkan tangkapan layar model, mesh di tepi lubang, kontur tegangan tiap tingkat mesh, dan hasil umur (Life). Gambar tidak ikut tersimpan otomatis, jadi tambahkan sebelum mencetak.</p>
    <input class="noprint" id="files" type="file" accept="image/*" multiple>
    <div id="figs"></div>`;
  const ck = (n, text) => `<label class="check"><input type="checkbox" data-f="ck-${n}"> ${text}</label>`;
  $('secCheck').innerHTML = `
    <h2 style="margin-top:0">Pernyataan sebelum mencetak</h2>
    ${ck(1, 'Langkah hitungan tangan saya tulis sendiri.')}${ck(2, 'Angka SolidWorks berasal dari model yang saya buat sendiri.')}
    ${ck(3, 'Lampiran memuat model, mesh, kontur tegangan tiap tingkat mesh, dan hasil umur.')}${ck(4, 'Saya memahami isi laporan ini dan bisa menjelaskannya bila ditanya.')}`;
}

const rows5 = () => [1, 2, 3, 4, 5].map((i) => ({ size: fields[`m${i}-size`], value: fields[`m${i}-val`] }));
const tdBadge = (v, j, d, life) => {
  if (j.status === 'kosong') return '–';
  const dd = j.diff ?? 0;
  return `${life ? sci(v) : fmt(v, d)} <span class="badge ${j.status}">${ICON[j.status]} ${dd >= 0 ? '+' : ''}${fmt(dd, 1)}%</span>`;
};

function update() {
  const k = task.key;
  const items = [
    { name: 'Kt (penampang bersih)', key: k.Kt, f: 'hKt', j: (v) => judgeP2(v, k.Kt, 2, 'hole-hand'), d: 3 },
    { name: 'σnet,a (MPa)', key: k.sigmaNet, f: 'hNet', j: (v) => judgeP2(v, k.sigmaNet, 1, 'hole-hand'), d: 2 },
    { name: 'σa,lokal (MPa)', key: k.sigLocal, f: 'hLoc', j: (v) => judgeP2(v, k.sigLocal, 3, 'hole-hand'), d: 1 },
    { name: 'b (eksponen S-N)', key: k.b, f: 'hB', j: (v) => judgeP2(Math.abs(v), Math.abs(k.b), 2, 'hole-hand'), d: 4 },
    { name: 'N umur (siklus)', key: k.N, f: 'hN', j: (v) => judgeLife(v, k.N, 1.15), life: true },
  ];
  $('outHand').innerHTML = `<table class="map"><thead><tr><th>Besaran</th><th>Kunci</th><th>Hitunganmu (selisih)</th></tr></thead><tbody>${items.map((l) => {
    const v = parseNum(fields[l.f]); const j = l.j(v);
    return `<tr><td>${l.name}</td><td><b>${l.life ? sci(l.key) : fmt(l.key, l.d)}</b></td><td>${tdBadge(v, j, l.d, l.life)}</td></tr>${j.msg && j.status !== 'ok' && j.status !== 'kosong' ? `<tr class="hint"><td></td><td colspan="2">${j.msg}</td></tr>` : ''}`;
  }).join('')}</tbody></table>`;

  const series = rows5();
  const a = assessConvergent(series, k.sigLocal, 8, 3);
  $('msgM').innerHTML = convergentText(a, 'σ di tepi lubang');
  for (let i = 1; i <= 5; i++) {
    const v = parseNum(fields[`m${i}-val`]);
    const j = judgeP2(v, k.sigLocal, 8, 'hole-fem');
    $(`m${i}-diff`).innerHTML = j.status === 'kosong' ? '–' : `<span class="badge ${j.status}">${ICON[j.status]} ${fmt(j.diff, 1)}%</span>`;
  }
  chart('chartM', cleanSeries(series), k.sigLocal, 'MPa', 'σ di tepi lubang', 8);
  const clean = cleanSeries(series);
  const fin = clean.length ? clean[clean.length - 1] : null;
  const Nfem = parseNum(fields.nFem);
  const jL = judgeLife(Nfem, k.N, 3);
  let txt = '';
  if (fin) txt += `Dari σ FEM terhalusmu (${fmt(fin.value, 1)} MPa), rumus Basquin memberi N ≈ <b>${sci(lifeFromAmp(fin.value, k.mat))}</b> siklus (kunci ${sci(k.N)}). `;
  if (jL.status !== 'kosong') txt += `<span style="color:${jL.status === 'ok' ? 'var(--good)' : 'var(--warn)'}"><b>N_FEM ${sci(Nfem)}: rasio ${fmt(jL.ratio, 2)} terhadap kunci.</b> ${jL.msg}</span>`;
  $('msgL').innerHTML = txt;
  const wl = [
    { name: `N las FAT ${FAT_WELD} (siklus)`, key: k.Nweld, f: 'wW', life: true },
    { name: 'Rasio N lubang / N las', key: k.ratioHoleWeld, f: 'wR' },
  ].map((l) => {
    const v = parseNum(fields[l.f]); const j = judgeLife(v, l.key, 1.15);
    return `<tr><td>${l.name}</td><td><b>${l.life ? sci(l.key) : fmt(l.key, 2)}</b></td><td>${tdBadge(v, j, 2, l.life)}</td></tr>`;
  }).join('');
  $('outWeld').innerHTML = `<table class="map"><thead><tr><th>Besaran</th><th>Kunci</th><th>Hitunganmu (selisih)</th></tr></thead><tbody>${wl}</tbody></table>`;
  $('sum').innerHTML = `<table class="map"><thead><tr><th>Ringkasan</th><th>Hitungan tangan</th><th>FEM, mesh terhalus${fin ? ` (${fmt(fin.size, 2)} mm)` : ''}</th></tr></thead><tbody>
    <tr><td>σ di tepi lubang (MPa)</td><td><b>${fmt(k.sigLocal, 1)}</b></td><td>${fin ? fmt(fin.value, 1) : '–'}</td></tr>
    <tr><td>Umur N (siklus)</td><td><b>${sci(k.N)}</b></td><td>${Nfem > 0 ? sci(Nfem) : '–'}</td></tr></tbody></table>`;
  updateCounters();
  updateProgress();
}

const REQUIRED = [
  { name: 'nama', label: 'Nama' }, { name: 'kelas', label: 'Kelas' }, { name: 'tanggal', label: 'Tanggal praktikum' },
  { name: 'hand', label: 'Langkah hitung', minWords: 25 },
  ...['hKt', 'hNet', 'hLoc', 'hB', 'hN'].map((n) => ({ name: n, label: `Hitungan: ${n}`, number: true })),
  { name: 'sw-versi', label: 'Versi SolidWorks' }, { name: 'sw-material', label: 'Material dan E' }, { name: 'sw-kualitas', label: 'Kualitas elemen' },
  { name: 'sw-sn', label: 'Kurva S-N yang dimasukkan' }, { name: 'sw-A', label: 'Set-up studi', minWords: 15 },
  { name: 'nFem', label: 'Umur N dari SolidWorks', number: true }, { name: 'wW', label: 'N las', number: true }, { name: 'wR', label: 'Rasio N lubang / N las', number: true },
  { name: 'an1', label: 'Analisis 1', minWords: 40 }, { name: 'an2', label: 'Analisis 2', minWords: 40 }, { name: 'an3', label: 'Analisis 3', minWords: 30 },
  { name: 'an4', label: 'Analisis 4', minWords: 40 }, { name: 'an5', label: 'Analisis 5', minWords: 40 }, { name: 'an-ks', label: 'Kesimpulan', minWords: 30 },
  ...[1, 2, 3, 4].map((n) => ({ name: `ck-${n}`, label: `Pernyataan ${n}`, checkbox: true })),
];

function updateProgress() {
  const missing = missingItems(fields, REQUIRED);
  const total = REQUIRED.length + 1;
  if (cleanSeries(rows5()).length < 3) missing.push('Tabel mesh (minimal 3 baris)');
  const done = total - missing.length;
  $('progress').innerHTML = `<b>Kelengkapan: ${done} dari ${total} bagian.</b>
    ${imported ? '<p class="note" style="margin:6px 0">Angka diambil dari lembar tugas P5 yang sudah kamu isi. Periksa dan ubah bila perlu.</p>' : ''}
    <div class="bar" aria-hidden="true"><i style="width:${(done / total) * 100}%"></i></div>
    ${missing.length ? `<details><summary>Yang belum terisi (${missing.length})</summary><ul>${missing.map((m) => `<li>${m}</li>`).join('')}</ul></details>` : '<span style="color:var(--good)">Lengkap. Siap dicetak.</span>'}`;
}

function updateCounters() {
  document.querySelectorAll('[data-wc]').forEach((s) => {
    const n = wordCount(fields[s.dataset.wc]); const min = +s.dataset.min;
    s.textContent = `${n} kata (disarankan minimal ${min})`;
    s.style.color = n >= min ? 'var(--good)' : 'var(--muted)';
  });
}
function autosize(t) { t.style.height = 'auto'; t.style.height = `${t.scrollHeight + 2}px`; }

const IMPORT_KEYS = /^(h|m\d-|nFem|w)/;
function importFromSheet(nim) {
  let src = {};
  try { src = JSON.parse(safe.get(`dkp:p5:${nim}`) || '{}'); } catch (_) { src = {}; }
  const out = {};
  for (const [k, v] of Object.entries(src)) if (IMPORT_KEYS.test(k) && String(v).trim() !== '') out[k] = v;
  return out;
}

function bind() {
  document.querySelectorAll('#report [data-f]').forEach((i) => {
    const name = i.dataset.f;
    if (i.type === 'checkbox') i.checked = !!fields[name];
    else if (fields[name] !== undefined) i.value = fields[name];
    if (i.tagName === 'TEXTAREA') autosize(i);
    const onChange = () => {
      fields[name] = i.type === 'checkbox' ? i.checked : i.value;
      if (i.tagName === 'TEXTAREA') autosize(i);
      safe.set(storeKey, JSON.stringify(fields));
      update();
    };
    i.addEventListener('input', onChange);
    if (i.tagName === 'SELECT') i.addEventListener('change', onChange);
  });
  $('files').addEventListener('change', (e) => {
    for (const f of e.target.files) {
      const fig = document.createElement('figure');
      const img = document.createElement('img');
      img.src = URL.createObjectURL(f); img.alt = f.name;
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
  if (task && task.nim === nim && !$('report').hidden) return;
  safe.set('dkp:nim', nim);
  task = generateP5(nim);
  storeKey = `dkp:lap-p5:${nim}`;
  const saved = safe.get(storeKey);
  imported = false;
  if (saved) { try { fields = JSON.parse(saved); } catch (_) { fields = {}; } } else {
    fields = importFromSheet(nim);
    imported = Object.keys(fields).length > 0;
    if (imported) safe.set(storeKey, JSON.stringify(fields));
  }
  $('report').hidden = false;
  build(task); bind(); update();
  document.querySelectorAll('#report textarea').forEach(autosize);
}

nimInput.addEventListener('input', show);
nimInput.addEventListener('change', show);
$('printBtn').addEventListener('click', () => window.print());
window.addEventListener('beforeprint', () => document.querySelectorAll('#report textarea').forEach(autosize));
nimInput.value = safe.get('dkp:nim') || '';
show();
