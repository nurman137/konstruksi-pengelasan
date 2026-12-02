import { residualBalance, deltaTYield, restrainedStress, heatInput, afterRelief, localMax, PROCESS_K } from './tegangan-sisa.js';
import { $, fmt, mountQuiz } from './ui.js';

const NS = 'http://www.w3.org/2000/svg';
const el = (name, attrs = {}, text) => {
  const e = document.createElementNS(NS, name);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  if (text !== undefined) e.textContent = text;
  return e;
};
const stat = ([k, v, u]) => `<div class="stat"><div class="k">${k}</div><div class="v">${v}</div><div class="u">${u}</div></div>`;

/* 1. suhu */
function renderA() {
  const sy = +$('aY').value; const dT = +$('aT').value;
  $('aYo').textContent = `${fmt(sy, 0)} MPa`; $('aTo').textContent = `${fmt(dT, 0)} K`;
  const s = restrainedStress(dT, sy);
  $('aRes').innerHTML = [
    ['ΔT sampai luluh = σy / (E·α)', fmt(deltaTYield(sy), 0), 'K'],
    ['Tegangan tertahan penuh, dibatasi luluh', fmt(s, 0), s >= sy ? 'MPa (sudah luluh)' : 'MPa (masih elastis)'],
    ['Rasio terhadap luluh', fmt(s / sy, 2), ''],
  ].map(stat).join('');
}
['aY', 'aT'].forEach((id) => $(id).addEventListener('input', renderA));

/* 2. kesetimbangan */
function renderB() {
  const W = +$('bW').value; const b = Math.min(+$('bB').value, W - 10); const eta = +$('bE').value;
  $('bWo').textContent = `${fmt(W, 0)} mm`; $('bBo').textContent = `${fmt(b, 0)} mm`; $('bEo').textContent = fmt(eta, 2);
  const sy = 355;
  const r = residualBalance({ W, b, sigY: sy, eta });
  const svg = $('svgRes'); svg.innerHTML = '';
  const L = 40; const R = 420; const Y0 = 100; const k = 70 / sy; // skala MPa → piksel
  const x = (mm) => L + (mm / W) * (R - L);
  svg.appendChild(el('line', { x1: L, x2: R, y1: Y0, y2: Y0, stroke: 'var(--muted)' }));
  const x1 = x((W - b) / 2); const x2 = x((W + b) / 2);
  const yt = Y0 - r.st * k; const yc = Y0 + Math.min(r.sc, 120) * k;
  svg.appendChild(el('polygon', { points: `${L},${Y0} ${L},${yc} ${x1},${yc} ${x1},${Y0}`, fill: 'var(--blue)', opacity: 0.35 }));
  svg.appendChild(el('polygon', { points: `${x2},${Y0} ${x2},${yc} ${R},${yc} ${R},${Y0}`, fill: 'var(--blue)', opacity: 0.35 }));
  svg.appendChild(el('polygon', { points: `${x1},${Y0} ${x1},${yt} ${x2},${yt} ${x2},${Y0}`, fill: 'var(--accent)', opacity: 0.55 }));
  svg.appendChild(el('text', { x: (x1 + x2) / 2, y: Math.max(yt - 6, 12), 'text-anchor': 'middle', fill: 'var(--accent)', 'font-weight': 700 }, `tarik ${fmt(r.st, 0)} MPa`));
  svg.appendChild(el('text', { x: (L + x1) / 2, y: Math.min(yc + 14, 196), 'text-anchor': 'middle', fill: 'var(--blue)', 'font-weight': 700 }, `tekan ${fmt(r.sc, 0)}`));
  svg.appendChild(el('text', { x: (x2 + R) / 2, y: Math.min(yc + 14, 196), 'text-anchor': 'middle', fill: 'var(--blue)', 'font-weight': 700 }, `tekan ${fmt(r.sc, 0)}`));
  svg.appendChild(el('text', { x: R, y: 196, 'text-anchor': 'end', class: 'muted' }, 'σ memanjang (MPa); atas = tarik'));
  $('bRes').innerHTML = [
    ['Tarik di las σt = η·σy', fmt(r.st, 0), 'MPa'],
    ['Tekan di sisi σc = σt·b/(W − b)', fmt(r.sc, 1), 'MPa'],
    ['Rasio σc / σt', fmt(r.sc / r.st, 3), 'sama dengan b/(W − b)'],
  ].map(stat).join('');
  $('bWarn').innerHTML = r.sc > 0.3 * sy ? `<div class="alert">Tekan sisa besar (${fmt(r.sc, 0)} MPa, ${fmt((r.sc / sy) * 100, 0)}% luluh). Pada pelat tipis ini cenderung menekuk di antara las.</div>` : '';
}
['bW', 'bB', 'bE'].forEach((id) => $(id).addEventListener('input', renderB));

/* 3. masukan panas */
$('hP').innerHTML = Object.entries(PROCESS_K).map(([id, p]) => `<option value="${id}">${p.nama}, k = ${fmt(p.k, 1)}</option>`).join('');
$('hP').value = '135';
function renderH() {
  const U = +$('hU').value; const I = +$('hI').value; const v = +$('hV').value; const k = PROCESS_K[$('hP').value].k;
  $('hUo').textContent = `${fmt(U, 1)} V`; $('hIo').textContent = `${fmt(I, 0)} A`; $('hVo').textContent = `${fmt(v, 1)} mm/s`;
  const Q = heatInput({ U, I, v, k });
  $('hRes').innerHTML = [
    ['Masukan panas Q', fmt(Q, 3), 'kJ/mm'],
    ['Daya busur U·I', fmt((U * I) / 1000, 2), 'kW'],
    ['Laju kecepatan', fmt(v * 60, 0), 'mm/menit'],
  ].map(stat).join('');
}
['hP', 'hU', 'hI', 'hV'].forEach((id) => { $(id).addEventListener('input', renderH); $(id).addEventListener('change', renderH); });

/* 4. fatigue */
function renderF() {
  const load = +$('fL').value; const rel = +$('fR').value / 100; const sy = 355;
  $('fLo').textContent = `${fmt(load, 0)} MPa`; $('fRo').textContent = `${fmt(rel * 100, 0)}%`;
  const res = afterRelief(sy, rel);
  const m = localMax({ sigMaxLoad: load, sigRes: res, sigY: sy });
  $('fRes').innerHTML = [
    ['Tegangan sisa tarik setelah pengurangan', fmt(res, 0), 'MPa (S355, mula-mula sekitar luluh)'],
    ['Beban + sisa', fmt(m.raw, 0), m.yields ? 'MPa, melebihi luluh' : 'MPa'],
    ['Tegangan lokal tertinggi', fmt(m.local, 0), m.yields ? 'MPa (dibatasi luluh, setempat meluluh)' : 'MPa'],
    ['Rentang beban Δσ', fmt(load, 0), 'MPa (tidak berubah oleh tegangan sisa, siklus R = 0)'],
  ].map(stat).join('');
}
['fL', 'fR'].forEach((id) => $(id).addEventListener('input', renderF));

renderA(); renderB(); renderH(); renderF();

mountQuiz($('quiz'), [
  { q: 'Tegangan sisa memanjang di sepanjang las apa adanya pada baja karbon umumnya...', options: ['Tekan mendekati luluh', 'Tarik mendekati luluh', 'Hampir nol'], answer: 1, why: 'Logam las dan HAZ menyusut saat dingin tetapi tertahan, sehingga tegang tarik hingga sekitar luluh. Tekan terjadi di pelat sekitarnya untuk menyeimbangkannya.' },
  { q: 'Zona tarik selebar 20 mm di pelat 200 mm dengan σt = 355 MPa. Tekan sisa di sisanya sekitar...', options: ['39 MPa', '355 MPa', '3,5 MPa'], answer: 0, why: 'σc = σt·b/(W − b) = 355·20/180 ≈ 39 MPa. Gaya tarik dan tekan harus seimbang.' },
  { q: 'Tegangan sisa tarik pada las apa adanya pada fatigue terutama menyebabkan...', options: ['Rentang Δσ yang efektif lebih kecil', 'Siklus bergeser ke atas sehingga Δσ penuh yang menentukan umur', 'Las menjadi lebih awet'], answer: 1, why: 'Tegangan sisa menggeser siklus ke atas dan tidak mengubah lebarnya. Karena itu pada las apa adanya kurva kelas FAT memakai Δσ penuh tanpa koreksi rasio R.' },
  { q: 'Kecepatan las dua kali lebih tinggi pada arus dan tegangan sama. Masukan panas menjadi...', options: ['Dua kali', 'Separuh', 'Tetap'], answer: 1, why: 'Q = k·U·I/(v·1000), sebanding dengan 1/v.' },
  { q: 'Mana yang membantu mengurangi distorsi sudut pada pelat tebal?', options: ['Alur V satu sisi dengan satu lapis tebal', 'Alur X dengan las bergantian di dua sisi', 'Menaikkan arus dan memperlambat las'], answer: 1, why: 'Las bergantian di dua sisi menyeimbangkan penyusutan terhadap tebal. Masukan panas yang lebih besar justru menambah distorsi.' },
  { q: 'Pengekangan kuat dipakai untuk menahan distorsi. Dampak pada tegangan sisa...', options: ['Tegangan sisa naik', 'Tegangan sisa turun', 'Tidak berpengaruh'], answer: 0, why: 'Penyusutan yang tertahan menjadi tegangan. Mengurangi distorsi dengan pengekangan biasanya menaikkan tegangan sisa.' },
]);
