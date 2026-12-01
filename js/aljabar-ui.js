import { FORMULAS, makeProblem, checkAnswer, scaleFactors } from './aljabar.js';
import { $, fmt, mountQuiz } from './ui.js';

const fSel = $('formula');
const tSel = $('target');
fSel.innerHTML = Object.entries(FORMULAS).map(([id, f]) => `<option value="${id}">${f.name}</option>`).join('');

const num = (x) => {
  // angka rapi: bulat jika bulat, selain itu maksimum 2 desimal
  const r = Math.round(x * 100) / 100;
  return r.toLocaleString('id-ID', { maximumFractionDigits: 2 });
};

let problem = null;

function fillTargets() {
  const f = FORMULAS[fSel.value];
  tSel.innerHTML = Object.entries(f.vars).map(([k, v]) => `<option value="${k}">${v.sym} (${v.unit})</option>`).join('');
  tSel.selectedIndex = Math.min(1, tSel.options.length - 1);
  renderLesson();
  newProblem();
}

function renderLesson() {
  const f = FORMULAS[fSel.value];
  const t = tSel.value;
  $('exprShow').textContent = f.expr;
  $('varList').textContent = Object.values(f.vars).map((v) => `${v.sym} dalam ${v.unit}`).join(' · ');
  $('algSteps').innerHTML = f.steps[t].map((s) => `<li>${s}</li>`).join('');
  $('unitCheck').innerHTML = `<b>Cek satuan:</b> ${f.units[t]}.`;
}

function newProblem() {
  problem = makeProblem(fSel.value, tSel.value);
  const f = FORMULAS[problem.formulaId];
  const givens = Object.entries(problem.given).map(([k, v]) => `<b>${f.vars[k].sym} = ${num(v)} ${f.vars[k].unit}</b>`).join(', ');
  const tv = f.vars[problem.target];
  $('probText').innerHTML = `Rumus <code>${f.expr}</code>. Diketahui ${givens}. Hitung <b>${tv.sym}</b>.`;
  $('ansLabel').innerHTML = `${tv.sym} <output>${tv.unit}</output>`;
  $('ans').value = '';
  $('probFb').textContent = '';
  const sub = Object.entries(problem.given).map(([k, v]) => `${f.vars[k].sym} = ${num(v)}`).join(',  ');
  $('probSol').innerHTML = `<ol class="steps">${f.steps[problem.target].map((s) => `<li>${s}</li>`).join('')}</ol>
    <span class="eq">${sub}\n${tv.sym} = ${num(problem.answer)} ${tv.unit}</span>`;
}

$('ans').addEventListener('input', () => {
  const val = parseFloat(String($('ans').value).replace(',', '.'));
  const fb = $('probFb');
  if (!Number.isFinite(val)) { fb.textContent = ''; return; }
  const res = checkAnswer(problem, val);
  const f = FORMULAS[problem.formulaId];
  if (res.ok) {
    fb.innerHTML = `<b style="color:var(--good)">Benar.</b> ${f.vars[problem.target].sym} = ${num(problem.answer)} ${f.vars[problem.target].unit}.`;
  } else {
    const r = val / problem.answer;
    const hint = Math.abs(Math.log10(r)) > 2.9 ? 'Selisihnya sekitar 1000 kali atau lebih: periksa satuan.' : r > 1 ? 'Hasilmu terlalu besar. Cek apakah seharusnya dibagi, bukan dikali.' : 'Hasilmu terlalu kecil. Cek apakah seharusnya dikali, bukan dibagi.';
    fb.innerHTML = `<span style="color:var(--bad)">Belum tepat.</span> ${hint}`;
  }
});

fSel.addEventListener('change', fillTargets);
tSel.addEventListener('change', () => { renderLesson(); newProblem(); });
$('newProb').addEventListener('click', newProblem);
fillTargets();

/* ---------- Rasa rumus ---------- */
const sc = { L: $('fL'), b: $('fb'), h: $('fh') };
function renderScale() {
  const f = { fL: +sc.L.value, fb: +sc.b.value, fh: +sc.h.value };
  $('fLo').textContent = `×${num(f.fL)}`; $('fbo').textContent = `×${num(f.fb)}`; $('fho').textContent = `×${num(f.fh)}`;
  const r = scaleFactors(f);
  const fac = (x) => x.toLocaleString('id-ID', { maximumFractionDigits: 3 });
  const card = (k, val, u) => `<div class="stat"><div class="k">${k}</div><div class="v">×${fac(val)}</div><div class="u">${u}</div></div>`;
  $('scaleRes').innerHTML = [
    card('Modulus penampang W', r.W, 'b · h²'),
    card('Tegangan σ (M tetap)', r.sigma, '1 / (b · h²)'),
    card('Lendutan δ (beban tetap)', r.delta, 'L³ / (b · h³)'),
  ].join('');
  $('scaleMsg').innerHTML = `Coba: tinggi ×2 (yang lain tetap) membuat σ jadi ×0,25 dan δ jadi ×0,125. Bentang ×2 membuat δ jadi ×8. Rumusnya yang memberi tahu, tanpa perlu menghitung ulang dari nol.`;
}
Object.values(sc).forEach((i) => i.addEventListener('input', renderScale));
renderScale();

mountQuiz($('quiz'), [
  {
    q: 'Dari σ = F / A, rumus untuk luas A adalah...',
    options: ['A = σ · F', 'A = F / σ', 'A = σ / F'],
    answer: 1,
    why: 'Kalikan kedua sisi dengan A: σ·A = F. Lalu bagi kedua sisi dengan σ: A = F / σ.',
  },
  {
    q: 'Dari M = F · d, jika M = 5.000.000 N·mm dan F = 10.000 N, berapa d?',
    options: ['500 mm', '50 mm', '5.000 mm'],
    answer: 0,
    why: 'd = M / F = 5.000.000 / 10.000 = 500 mm. Satuan: N·mm dibagi N menghasilkan mm.',
  },
  {
    q: 'Bentang balok dijadikan dua kali panjangnya (beban dan penampang tetap). Lendutannya sekitar...',
    options: ['2 kali', '4 kali', '8 kali'],
    answer: 2,
    why: 'δ sebanding dengan L³. Dua kali panjang berarti 2³ = 8 kali lendutan. Karena itu bentang panjang sangat sensitif.',
  },
  {
    q: 'Kapasitas las F = fvw · a · l. Panjang las dijadikan dua kali. Kapasitasnya...',
    options: ['Dua kali', 'Empat kali', 'Tetap'],
    answer: 0,
    why: 'F sebanding dengan l (pangkat satu), jadi dua kali panjang memberi dua kali kapasitas. Throat a juga sebanding, tetapi leg yang dua kali membuat volume las naik empat kali.',
  },
]);
