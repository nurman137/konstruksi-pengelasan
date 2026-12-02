import { generateP7, judgeP7 } from './tugas7.js';
import { normalizeNim } from './tugas.js';
import { $, fmt } from './ui.js';
import { ICON } from './p2-bersama.js';

const parse = (v) => parseFloat(String(v ?? '').replace(',', '.'));
const sci = (x) => (x >= 1e4 || x < 1e-2 ? x.toExponential(2).replace('.', ',') : fmt(x, 2));

const nimInput = $('nim');
let task = null; let fields = {}; let storeKey = '';
const safe = {
  get(k) { try { return localStorage.getItem(k); } catch (_) { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch (_) { /* abaikan */ } },
};
const numField = (name, label, unit) => `<div class="ctl"><label for="f_${name}">${label} <output>${unit}</output></label>
  <input id="f_${name}" data-f="${name}" type="text" inputmode="decimal" autocomplete="off" placeholder="angka"></div>`;
const selField = (name, label) => `<div class="ctl"><label for="f_${name}">${label}</label>
  <select id="f_${name}" data-f="${name}"><option value="">Pilih…</option><option value="ya">Memenuhi</option><option value="tidak">Tidak memenuhi</option></select></div>`;
const hint = (j) => (j.msg && j.status !== 'ok' && j.status !== 'kosong' ? `<tr class="hint"><td></td><td colspan="2">${j.msg}</td></tr>` : '');

function numRow(it) {
  const v = parse(fields[it.f]); const j = judgeP7(v, it.key, it.tol);
  const keyTxt = it.life ? sci(it.key) : fmt(it.key, it.d);
  const shown = j.status === 'kosong' ? '–' : `${it.life ? sci(v) : fmt(v, it.d)} <span class="badge ${j.status}">${ICON[j.status]} ${j.diff >= 0 ? '+' : ''}${fmt(j.diff, 1)}%</span>`;
  return `<tr><td>${it.name}</td><td><b>${keyTxt}</b></td><td>${shown}</td></tr>${hint(j)}`;
}

function update() {
  const k = task.key;
  const items = [
    { name: 'Tebal hitung t (mm)', key: k.tReq, f: 'hT', tol: 1, d: 3 },
    { name: 'Pelat standar terpilih (mm)', key: k.plate, f: 'hP', tol: 0.5, d: 0 },
    { name: 'Tegangan membran σ (MPa)', key: k.sigma, f: 'hS', tol: 1, d: 1 },
    { name: 'Umur N (siklus)', key: k.N, f: 'hN', tol: 2, life: true },
    { name: 'Umur (tahun)', key: k.years, f: 'hY', tol: 2, d: 1 },
    { name: 'K pada cacat a (MPa√m)', key: k.Kapp, f: 'hK', tol: 2, d: 2 },
    { name: 'a_c tanpa tegangan sisa (mm)', key: k.aC, f: 'hA', tol: 3, d: 1 },
    { name: 'K dengan σ + σy (MPa√m)', key: k.KappRes, f: 'hKr', tol: 2, d: 1 },
    { name: 'a_c dengan σ + σy (mm)', key: k.aCres, f: 'hAr', tol: 3, d: 2 },
  ];
  $('handOut').innerHTML = `<table class="map"><thead><tr><th>Besaran</th><th>Kunci</th><th>Hitunganmu (selisih)</th></tr></thead><tbody>${items.map(numRow).join('')}</tbody></table>`;

  const dec = [
    { name: `Umur fatigue memenuhi umur rancangan ${task.lifeReq} tahun?`, f: 'dF', ok: task.passFatigue, why: `Umur ${fmt(k.years, 1)} tahun ${task.passFatigue ? '≥' : '<'} ${task.lifeReq} tahun.` },
    { name: `Cacat ${fmt(task.a, 0)} mm aman dari patah getas dengan tegangan sisa (a < a_c)?`, f: 'dR', ok: k.passRes, why: `a_c dengan σ + σy = ${fmt(k.aCres, 2)} mm, cacat ${fmt(task.a, 0)} mm ${k.passRes ? 'lebih kecil' : 'lebih besar'}.` },
  ].map((d) => {
    const v = fields[d.f];
    if (!v) return `<tr><td>${d.name}</td><td><b>${d.ok ? 'Memenuhi' : 'Tidak memenuhi'}</b></td><td>–</td></tr>`;
    const same = (v === 'ya') === d.ok;
    return `<tr><td>${d.name}</td><td><b>${d.ok ? 'Memenuhi' : 'Tidak memenuhi'}</b></td><td>${v === 'ya' ? 'Memenuhi' : 'Tidak memenuhi'} <span class="badge ${same ? 'ok' : 'periksa'}">${same ? '✓' : '!'}</span></td></tr>${same ? '' : `<tr class="hint"><td></td><td colspan="2">${d.why}</td></tr>`}`;
  }).join('');
  $('decideOut').innerHTML = `<table class="map"><thead><tr><th>Keputusan</th><th>Kunci</th><th>Jawabanmu</th></tr></thead><tbody>${dec}</tbody></table>`;

  if (task.E >= 1) {
    $('altOut').innerHTML = '<p class="note">E soalmu sudah 1,0, jadi tidak ada penghematan. Bandingkan dengan E = 0,85 di modul bejana.</p>';
  } else {
    $('altOut').innerHTML = `<table class="map"><thead><tr><th>Besaran</th><th>Kunci</th><th>Hitunganmu (selisih)</th></tr></thead><tbody>${[
      { name: 'Pelat dengan E = 1,0 (mm)', key: k.plateFull, f: 'aP', tol: 0.5, d: 0 },
      { name: 'Penghematan tebal (%)', key: k.saving * 100, f: 'aS', tol: 3, d: 1 },
    ].map((it) => (k.saving > 0 ? numRow(it) : `<tr><td>${it.name}</td><td><b>${fmt(it.key, it.d)}</b></td><td>–</td></tr>`)).join('')}</tbody></table>`;
  }
}

function bind() {
  document.querySelectorAll('#task [data-f]').forEach((i) => {
    const name = i.dataset.f;
    if (fields[name] !== undefined) i.value = fields[name];
    const on = () => { fields[name] = i.value; safe.set(storeKey, JSON.stringify(fields)); update(); };
    i.addEventListener('input', on);
    if (i.tagName === 'SELECT') i.addEventListener('change', on);
  });
}

function show() {
  const nim = normalizeNim(nimInput.value);
  if (nim.length < 4) { $('task').hidden = true; task = null; return; }
  if (task && task.nim === nim && !$('task').hidden) return;
  safe.set('dkp:nim', nim);
  task = generateP7(nim);
  storeKey = `dkp:p7:${nim}`;
  try { fields = JSON.parse(safe.get(storeKey) || '{}'); } catch (_) { fields = {}; }
  $('task').hidden = false;
  $('nimShow').textContent = nim;
  const row = (kk, v, u) => `<tr><td>${kk}</td><td>${v}</td><td>${u}</td></tr>`;
  $('data').innerHTML = `<thead><tr><th>Data</th><th>Nilai</th><th>Satuan</th></tr></thead><tbody>
    ${row('Tekanan desain P', fmt(task.P, 1), 'MPa')}${row('Diameter dalam Di', fmt(task.Di, 0), 'mm')}${row('Tegangan izin S', fmt(task.S, 0), 'MPa')}
    ${row('Efisiensi sambungan E', fmt(task.E, 2), '')}${row('Kelonggaran korosi c', fmt(task.c, 1), 'mm')}
    ${row('Cacat terbesar yang lolos pemeriksaan a (retak tepi)', fmt(task.a, 0), 'mm')}${row('Ketangguhan Kmat', fmt(task.Kmat, 0), 'MPa√m')}
    ${row('Siklus tekanan 0 → P', fmt(task.nDay, 0), 'per hari')}${row('Umur rancangan', fmt(task.lifeReq, 0), 'tahun')}</tbody>`;
  $('hand').innerHTML = numField('hT', 'Tebal hitung t', 'mm') + numField('hP', 'Pelat standar terpilih', 'mm') + numField('hS', 'Tegangan membran σ', 'MPa')
    + numField('hN', 'Umur N', 'siklus') + numField('hY', 'Umur', 'tahun') + numField('hK', 'K pada cacat a', 'MPa√m')
    + numField('hA', 'a_c tanpa tegangan sisa', 'mm') + numField('hKr', 'K dengan σ + σy', 'MPa√m') + numField('hAr', 'a_c dengan σ + σy', 'mm');
  $('decide').innerHTML = selField('dF', 'Fatigue terhadap umur rancangan') + selField('dR', 'Patah getas dengan tegangan sisa');
  $('alt').innerHTML = task.E < 1 ? numField('aP', 'Pelat dengan E = 1,0', 'mm') + numField('aS', 'Penghematan tebal', '%') : '';
  bind();
  update();
}

nimInput.addEventListener('input', show);
nimInput.addEventListener('change', show);
nimInput.value = safe.get('dkp:nim') || '';
show();
