import { generateP6, judgeP6, assessSingular, cleanSeries } from './tugas6.js';
import { normalizeNim } from './tugas.js';
import { $, fmt } from './ui.js';
import { chart, ICON } from './p2-bersama.js';

const parse = (v) => parseFloat(String(v ?? '').replace(',', '.'));
const sci = (x) => (x >= 1e4 || x < 1e-2 ? x.toExponential(2).replace('.', ',') : fmt(x, 2));

const nimInput = $('nim');
let task = null; let fields = {}; let storeKey = '';
const safe = {
  get(k) { try { return localStorage.getItem(k); } catch (_) { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch (_) { /* abaikan */ } },
};
const cell = (name, ph, label) => `<input data-f="${name}" type="text" inputmode="decimal" autocomplete="off" placeholder="${ph}" aria-label="${label}">`;
const numField = (name, label, unit) => `<div class="ctl"><label for="f_${name}">${label} <output>${unit}</output></label>
  <input id="f_${name}" data-f="${name}" type="text" inputmode="decimal" autocomplete="off" placeholder="angka"></div>`;

function badge(v, j, life) {
  if (j.status === 'kosong') return '–';
  return `${life ? sci(v) : fmt(v, 2)} <span class="badge ${j.status}">${ICON[j.status]} ${j.diff >= 0 ? '+' : ''}${fmt(j.diff, 1)}%</span>`;
}
const hint = (j) => (j.msg && j.status !== 'ok' && j.status !== 'kosong' ? `<tr class="hint"><td></td><td colspan="2">${j.msg}</td></tr>` : '');

function update() {
  const k = task.key;
  const items = [];
  k.rows.forEach((r, i) => {
    items.push({ name: `Blok ${i + 1}: Δσ (MPa)`, key: r.range, f: `b${i + 1}-rg`, tol: 1 });
    items.push({ name: `Blok ${i + 1}: N (siklus)`, key: r.N, f: `b${i + 1}-N`, tol: 2, life: true });
    items.push({ name: `Blok ${i + 1}: D = n/N`, key: r.D, f: `b${i + 1}-D`, tol: 3, d4: true });
  });
  items.push({ name: 'Total D (per tahun)', key: k.D, f: 'hD', tol: 3, d4: true });
  items.push({ name: 'Umur sambungan (tahun)', key: k.years, f: 'hY', tol: 3 });
  items.push({ name: 'Δσeq (MPa)', key: k.deq, f: 'hEq', tol: 2 });
  items.push({ name: `Umur setelah naik ${task.k} kelas (tahun)`, key: k.yearsImproved, f: 'hYi', tol: 3 });
  const body = items.map((it) => {
    const v = parse(fields[it.f]); const j = judgeP6(v, it.key, it.tol);
    const keyTxt = it.life ? sci(it.key) : it.d4 ? fmt(it.key, 4) : fmt(it.key, 2);
    const shown = j.status === 'kosong' ? '–' : (it.life ? badge(v, j, true) : `${it.d4 ? fmt(v, 4) : fmt(v, 2)} <span class="badge ${j.status}">${ICON[j.status]} ${j.diff >= 0 ? '+' : ''}${fmt(j.diff, 1)}%</span>`);
    return `<tr><td>${it.name}</td><td><b>${keyTxt}</b></td><td>${shown}</td></tr>${hint(j)}`;
  }).join('');
  $('handOut').innerHTML = `<table class="map"><thead><tr><th>Besaran</th><th>Kunci</th><th>Hitunganmu (selisih)</th></tr></thead><tbody>${body}</tbody></table>`;

  const fem = [
    { name: 'Jumlah reaksi tumpuan (N) = Fmaks blok terberat', key: k.big.Fmax, f: 'fR', tol: 1, d: 0 },
    { name: 'σ arah tarik jauh dari las (MPa)', key: k.big.smax, f: 'fPl', tol: 5, d: 1 },
  ].map((it) => {
    const v = parse(fields[it.f]); const j = judgeP6(v, it.key, it.tol);
    return `<tr><td>${it.name}</td><td><b>${fmt(it.key, it.d)}</b></td><td>${j.status === 'kosong' ? '–' : `${fmt(v, it.d)} <span class="badge ${j.status}">${ICON[j.status]} ${fmt(j.diff, 1)}%</span>`}</td></tr>${hint(j)}`;
  }).join('');
  $('femOut').innerHTML = `<table class="map"><thead><tr><th>Pemeriksaan model</th><th>Kunci (statika)</th><th>FEM-mu (selisih)</th></tr></thead><tbody>${fem}</tbody></table>`;

  const series = [1, 2, 3, 4, 5].map((i) => ({ size: fields[`t${i}-size`], value: fields[`t${i}-val`] }));
  const a = assessSingular(series);
  const c = { singular: 'var(--bad)', konvergen: 'var(--warn)', 'tidak-jelas': 'var(--warn)', kurang: 'var(--muted)' }[a.status];
  const msg = {
    kurang: `Isi minimal tiga ukuran elemen (baru ${a.n}).`,
    singular: `<b>Von Mises di kaki las: naik terus</b> (×${fmt(a.total || 0, 2)}). Ini singularitas pada sudut tajam. Angka ini <b>tidak boleh dimasukkan ke kurva kelas FAT</b>. Kurva FAT dipakai dengan tegangan nominal; untuk tegangan yang memuat efek geometri las dipakai hot-spot atau takik efektif.`,
    konvergen: '<b>Von Mises di kaki las tampak stabil.</b> Tidak lazim untuk sudut tajam; mungkin kaki las kamu bulatkan atau mesh belum cukup halus. Jelaskan pilihan pemodelanmu di laporan.',
    'tidak-jelas': '<b>Pola belum jelas.</b> Perhalus daerah kaki las secara konsisten dan baca di titik yang sama.',
  }[a.status];
  $('msgT').innerHTML = `<span style="color:${c}">${msg}</span>`;
  chart('chartT', cleanSeries(series), null, 'MPa', 'von Mises di kaki las');
}

function bind() {
  document.querySelectorAll('#task [data-f]').forEach((i) => {
    const name = i.dataset.f;
    if (fields[name] !== undefined) i.value = fields[name];
    i.addEventListener('input', () => { fields[name] = i.value; safe.set(storeKey, JSON.stringify(fields)); update(); });
  });
}

function show() {
  const nim = normalizeNim(nimInput.value);
  if (nim.length < 4) { $('task').hidden = true; task = null; return; }
  if (task && task.nim === nim && !$('task').hidden) return;
  safe.set('dkp:nim', nim);
  task = generateP6(nim);
  storeKey = `dkp:p6:${nim}`;
  try { fields = JSON.parse(safe.get(storeKey) || '{}'); } catch (_) { fields = {}; }
  $('task').hidden = false;
  $('nimShow').textContent = nim;
  const row = (kk, v, u) => `<tr><td>${kk}</td><td>${v}</td><td>${u}</td></tr>`;
  $('data').innerHTML = `<thead><tr><th>Data</th><th>Nilai</th><th>Satuan</th></tr></thead><tbody>
    ${row('Lebar W', fmt(task.W, 0), 'mm')}${row('Tebal t', fmt(task.t, 0), 'mm')}${row('Panjang L', fmt(task.L, 0), 'mm')}
    ${row(`Kelas detail FAT (${task.preset.nama})`, fmt(task.FAT, 0), 'MPa')}${row('Perbaikan setelah pasca-las', `naik ${task.k} kelas`, '')}</tbody>`;
  $('blocks').innerHTML = `<thead><tr><th>Blok</th><th>Fmaks (N)</th><th>Fmin (N)</th><th>n (siklus per tahun)</th></tr></thead><tbody>
    ${task.blocks.map((b, i) => `<tr><td>${i + 1}</td><td>${fmt(b.Fmax, 0)}</td><td>${fmt(b.Fmin, 0)}</td><td>${fmt(b.n, 0)}</td></tr>`).join('')}</tbody>`;
  $('sizes').innerHTML = `<div class="stat"><div class="k">Ukuran elemen disarankan di kaki las</div><div class="v" style="font-size:1rem">${task.sizes.map((s) => fmt(s, 2)).join(' → ')} mm</div><div class="u">kasar → halus = t/2, t/4, t/8, t/16</div></div>`;
  const hr = task.blocks.map((b, i) => `<tr><td>${i + 1}</td><td>${cell(`b${i + 1}-rg`, 'MPa', `Δσ blok ${i + 1}`)}</td><td>${cell(`b${i + 1}-N`, 'siklus', `N blok ${i + 1}`)}</td><td>${cell(`b${i + 1}-D`, 'n/N', `D blok ${i + 1}`)}</td></tr>`).join('');
  $('handTable').innerHTML = `<table class="map"><thead><tr><th>Blok</th><th>Δσ (MPa)</th><th>N (siklus)</th><th>D = n/N</th></tr></thead><tbody>${hr}</tbody></table>`;
  $('handTotals').innerHTML = numField('hD', 'Total D per tahun', '') + numField('hY', 'Umur sambungan', 'tahun') + numField('hEq', 'Δσeq', 'MPa') + numField('hYi', `Umur setelah naik ${task.k} kelas`, 'tahun');
  $('femNums').innerHTML = numField('fR', 'Jumlah reaksi tumpuan', 'N') + numField('fPl', 'σ arah tarik jauh dari las', 'MPa');
  const mr = [1, 2, 3, 4, 5].map((i) => `<tr><td>${cell(`t${i}-size`, 'mm', `Ukuran elemen baris ${i}`)}</td><td>${cell(`t${i}-val`, 'MPa', `von Mises kaki las baris ${i}`)}</td></tr>`).join('');
  $('meshT').innerHTML = `<div class="tablewrap"><table class="map"><thead><tr><th>Ukuran elemen (mm)</th><th>von Mises di kaki las (MPa)</th></tr></thead><tbody>${mr}</tbody></table></div>`;
  bind();
  update();
}

nimInput.addEventListener('input', show);
nimInput.addEventListener('change', show);
nimInput.value = safe.get('dkp:nim') || '';
show();
