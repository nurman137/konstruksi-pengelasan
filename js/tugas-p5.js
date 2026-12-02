import { generateP5, judgeLife, lifeFromAmp, FAT_WELD } from './tugas5.js';
import { assessConvergent, cleanSeries, judgeP2 } from './tugas2.js';
import { normalizeNim } from './tugas.js';
import { $, fmt } from './ui.js';
import { chart, convergentText, ICON } from './p2-bersama.js';

const parse = (v) => parseFloat(String(v ?? '').replace(',', '.'));
const sci = (x) => (x >= 1e4 || x < 1e-2 ? x.toExponential(2).replace('.', ',') : fmt(x, 2));

const nimInput = $('nim');
let task = null;
let fields = {};
let storeKey = '';
const safe = {
  get(k) { try { return localStorage.getItem(k); } catch (_) { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch (_) { /* abaikan */ } },
};

const numField = (name, label, unit) => `<div class="ctl"><label for="f_${name}">${label} <output>${unit}</output></label>
  <input id="f_${name}" data-f="${name}" type="text" inputmode="decimal" autocomplete="off" placeholder="angka"></div>`;
const cell = (name, ph, label) => `<input data-f="${name}" type="text" inputmode="decimal" autocomplete="off" placeholder="${ph}" aria-label="${label}">`;

function badgeOf(v, j, digits, isLife) {
  if (j.status === 'kosong') return '–';
  const num = isLife ? sci(v) : fmt(v, digits);
  const d = j.diff ?? 0;
  return `${num} <span class="badge ${j.status}">${ICON[j.status]} ${d >= 0 ? '+' : ''}${fmt(d, 1)}%</span>`;
}
const hint = (j) => (j.msg && j.status !== 'ok' && j.status !== 'kosong' ? `<tr class="hint"><td></td><td colspan="2">${j.msg}</td></tr>` : '');

function update() {
  const k = task.key;
  const lines = [
    { name: 'Kt (penampang bersih)', key: k.Kt, f: 'hKt', judge: (v) => judgeP2(v, k.Kt, 2, 'hole-hand'), d: 3 },
    { name: 'σnet,a (MPa)', key: k.sigmaNet, f: 'hNet', judge: (v) => judgeP2(v, k.sigmaNet, 1, 'hole-hand'), d: 2 },
    { name: 'σa,lokal (MPa)', key: k.sigLocal, f: 'hLoc', judge: (v) => judgeP2(v, k.sigLocal, 3, 'hole-hand'), d: 1 },
    { name: 'b (eksponen S-N)', key: k.b, f: 'hB', judge: (v) => judgeP2(Math.abs(v), Math.abs(k.b), 2, 'hole-hand'), d: 4, absVal: true },
    { name: 'N umur (siklus)', key: k.N, f: 'hN', judge: (v) => judgeLife(v, k.N, 1.15), life: true },
  ];
  const rows = lines.map((l) => {
    const v = parse(fields[l.f]);
    const j = l.judge(v);
    return `<tr><td>${l.name}</td><td><b>${l.life ? sci(l.key) : fmt(l.key, l.d)}</b></td><td>${badgeOf(v, j, l.d, l.life)}</td></tr>${hint(j)}`;
  }).join('');
  $('handOut').innerHTML = `<table class="map"><thead><tr><th>Besaran</th><th>Kunci</th><th>Hitunganmu (selisih)</th></tr></thead><tbody>${rows}</tbody></table>`;

  // deret mesh
  const series = [1, 2, 3, 4, 5].map((i) => ({ size: fields[`m${i}-size`], value: fields[`m${i}-val`] }));
  const a = assessConvergent(series, k.sigLocal, 8, 3);
  $('msgM').innerHTML = convergentText(a, 'σ di tepi lubang');
  for (let i = 1; i <= 5; i++) {
    const v = parse(fields[`m${i}-val`]);
    const j = judgeP2(v, k.sigLocal, 8, 'hole-fem');
    $(`m${i}-diff`).innerHTML = j.status === 'kosong' ? '–' : `<span class="badge ${j.status}">${ICON[j.status]} ${fmt(j.diff, 1)}%</span>`;
  }
  chart('chartM', cleanSeries(series), k.sigLocal, 'MPa', 'σ di tepi lubang', 8);

  // umur dari FEM
  const clean = cleanSeries(series);
  const sFem = clean.length ? clean[clean.length - 1].value : NaN;
  const Nfem = parse(fields.nFem);
  const jL = judgeLife(Nfem, k.N, 3);
  let txt = '';
  if (Number.isFinite(sFem) && clean.length >= 1) {
    const Nest = lifeFromAmp(sFem, k.mat);
    txt += `Dari σ FEM terhalusmu (${fmt(sFem, 1)} MPa), rumus Basquin memberi N ≈ <b>${sci(Nest)}</b> siklus (kunci ${sci(k.N)}, rasio ${fmt(Nest / k.N, 2)}). `;
  }
  if (jL.status !== 'kosong') txt += `<span style="color:${jL.status === 'ok' ? 'var(--good)' : 'var(--warn)'}"><b>N<sub>FEM</sub> ${sci(Nfem)}: rasio ${fmt(jL.ratio, 2)} terhadap kunci.</b> ${jL.msg}</span>`;
  $('msgL').innerHTML = txt;

  // las
  const wl = [
    { name: 'N las FAT 90 (siklus)', key: k.Nweld, f: 'wW' },
    { name: 'Rasio N lubang / N las', key: k.ratioHoleWeld, f: 'wR', plain: true },
  ].map((l) => {
    const v = parse(fields[l.f]);
    const j = judgeLife(v, l.key, 1.15);
    return `<tr><td>${l.name}</td><td><b>${l.plain ? fmt(l.key, 2) : sci(l.key)}</b></td><td>${badgeOf(v, j, 2, !l.plain)}</td></tr>${l.plain ? (j.status === 'periksa' ? '<tr class="hint"><td></td><td colspan="2">Rasio = N hitungan tangan pelat berlubang ÷ N las. Cek kedua umur yang dipakai.</td></tr>' : hint(j)) : hint(j)}`;
  }).join('');
  $('weldOut').innerHTML = `<table class="map"><thead><tr><th>Besaran</th><th>Kunci</th><th>Hitunganmu (selisih)</th></tr></thead><tbody>${wl}</tbody></table>`;
}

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
  if (task && task.nim === nim && !$('task').hidden) return;
  safe.set('dkp:nim', nim);
  task = generateP5(nim);
  storeKey = `dkp:p5:${nim}`;
  try { fields = JSON.parse(safe.get(storeKey) || '{}'); } catch (_) { fields = {}; }
  $('task').hidden = false;
  $('nimShow').textContent = nim;
  const row = (kk, v, u) => `<tr><td>${kk}</td><td>${v}</td><td>${u}</td></tr>`;
  $('data').innerHTML = `<thead><tr><th>Data</th><th>Nilai</th><th>Satuan</th></tr></thead><tbody>
    ${row('Lebar W', fmt(task.W, 0), 'mm')}${row('Diameter lubang d', fmt(task.d, 0), 'mm')}${row('Tebal t', fmt(task.t, 0), 'mm')}${row('Panjang L', fmt(task.L, 0), 'mm')}${row('Amplitudo gaya F (R = −1)', fmt(task.F, 0), 'N')}</tbody>`;
  $('dataSN').innerHTML = `<thead><tr><th>Titik kurva S-N</th><th>Amplitudo tegangan</th></tr></thead><tbody>
    ${row('N = 10³ siklus (S1000)', fmt(task.S1000, 0), 'MPa')}${row('N = 10⁶ siklus (S1e6)', fmt(task.S1e6, 0), 'MPa')}</tbody>`;
  $('sizes').innerHTML = `<div class="stat"><div class="k">Ukuran elemen disarankan di tepi lubang</div><div class="v" style="font-size:1rem">${task.sizes.map((s) => fmt(s, 2)).join(' → ')} mm</div><div class="u">kasar → halus = d/2, d/4, d/8, d/16</div></div>`;
  $('hand').innerHTML = numField('hKt', 'Kt (penampang bersih)', '') + numField('hNet', 'σnet,a', 'MPa') + numField('hLoc', 'σa,lokal = Kt · σnet,a', 'MPa') + numField('hB', 'Eksponen b', '') + numField('hN', 'Umur N', 'siklus');
  const mrows = [1, 2, 3, 4, 5].map((i) => `<tr><td>${cell(`m${i}-size`, 'mm', `Ukuran elemen baris ${i}`)}</td><td>${cell(`m${i}-val`, 'MPa', `σ tepi lubang baris ${i}`)}</td><td id="m${i}-diff">–</td></tr>`).join('');
  $('mesh').innerHTML = `<div class="tablewrap"><table class="map"><thead><tr><th>Ukuran elemen (mm)</th><th>σ di tepi lubang (MPa)</th><th>Selisih terhadap kunci</th></tr></thead><tbody>${mrows}</tbody></table></div>`;
  $('femLife').innerHTML = numField('nFem', 'Umur N dari SolidWorks (N_FEM)', 'siklus');
  $('weld').innerHTML = numField('wW', `N las FAT ${FAT_WELD}`, 'siklus') + numField('wR', 'Rasio N lubang / N las', '');
  bind();
  update();
}

nimInput.addEventListener('input', show);
nimInput.addEventListener('change', show);
nimInput.value = safe.get('dkp:nim') || '';
show();
