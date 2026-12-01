import { props, profile, bendingAt, shearAt, vonMises, principal, tresca, vonMisesPlane, webFlangeShearFlow, weldDesignStrength, requiredThroat } from './tegangan.js';
import { $, fmt, mountQuiz } from './ui.js';

const NS = 'http://www.w3.org/2000/svg';
const el = (name, attrs = {}, text) => {
  const e = document.createElementNS(NS, name);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  if (text !== undefined) e.textContent = text;
  return e;
};
const YIELD = 355; // MPa, S355

const SHAPES = {
  isec: { params: [['bf', 'Lebar sayap bf', 40, 200, 5, 100], ['tf', 'Tebal sayap tf', 4, 30, 1, 10], ['h', 'Tinggi total h', 60, 400, 5, 200], ['tw', 'Tebal badan tw', 4, 20, 1, 8]] },
  rect: { params: [['b', 'Lebar b', 10, 200, 5, 50], ['h', 'Tinggi h', 20, 400, 5, 100]] },
};
const st = { shape: 'isec', d: {} };

function buildDims() {
  st.d = {};
  $('dims').innerHTML = SHAPES[st.shape].params.map(([k, label, min, max, step, val]) => {
    st.d[k] = val;
    return `<div class="ctl"><label for="p_${k}">${label} <output id="o_${k}">${val} mm</output></label><input id="p_${k}" data-k="${k}" type="range" min="${min}" max="${max}" step="${step}" value="${val}"></div>`;
  }).join('');
  $('dims').querySelectorAll('input').forEach((i) => i.addEventListener('input', () => { st.d[i.dataset.k] = +i.value; render(); }));
}

function validDims() {
  try { props(st.shape, st.d); return true; } catch (_) { return false; }
}

/* ---------- Gambar ---------- */
function drawSection(svg, yMark) {
  svg.innerHTML = '';
  const g = el('g');
  svg.appendChild(g);
  const d = st.d; const h = d.h;
  const w = st.shape === 'isec' ? d.bf : d.b;
  const sc = Math.min(190 / h, 200 / w);
  const cx = 160; const cy = 135;
  const X = (x) => cx + x * sc; const Y = (y) => cy - y * sc;
  const fill = { fill: 'var(--accent)', opacity: 0.75, stroke: 'var(--accent)' };
  g.appendChild(el('text', { x: 160, y: 14, 'text-anchor': 'middle', 'font-weight': 700 }, 'Penampang'));
  g.appendChild(el('line', { x1: 20, x2: 300, y1: cy, y2: cy, class: 'axis', 'stroke-dasharray': '6 3' }));
  g.appendChild(el('text', { x: 24, y: cy - 4, class: 'muted' }, 'sumbu netral'));
  if (st.shape === 'rect') {
    g.appendChild(el('rect', { x: X(-d.b / 2), y: Y(h / 2), width: d.b * sc, height: h * sc, ...fill }));
  } else {
    g.appendChild(el('rect', { x: X(-d.bf / 2), y: Y(h / 2), width: d.bf * sc, height: d.tf * sc, ...fill }));
    g.appendChild(el('rect', { x: X(-d.bf / 2), y: Y(-h / 2 + d.tf), width: d.bf * sc, height: d.tf * sc, ...fill }));
    g.appendChild(el('rect', { x: X(-d.tw / 2), y: Y(h / 2 - d.tf), width: d.tw * sc, height: (h - 2 * d.tf) * sc, ...fill }));
  }
  g.appendChild(el('line', { x1: 20, x2: 300, y1: Y(yMark), y2: Y(yMark), stroke: 'var(--text)', 'stroke-width': 1.5, 'stroke-dasharray': '2 3' }));
  g.appendChild(el('circle', { cx: 160, cy: Y(yMark), r: 4, fill: 'var(--text)' }));
  g.appendChild(el('text', { x: 296, y: Y(yMark) - 5, 'text-anchor': 'end' }, `y = ${fmt(yMark, 0)} mm`));
  g.appendChild(el('text', { x: 160, y: 252, 'text-anchor': 'middle', class: 'muted' }, `h = ${fmt(h, 0)} mm`));
}

function drawProfile(svg, data, key, { color, title, unit, yMark, symmetric, yieldAt }) {
  svg.innerHTML = '';
  const g = el('g');
  svg.appendChild(g);
  const h = st.d.h;
  const L = 44; const R = 304; const T = 28; const B = 236;
  const Y = (y) => B - ((y + h / 2) / h) * (B - T);
  const vals = data.map((p) => p[key]);
  const mx = Math.max(1e-9, ...vals.map((v) => Math.abs(v)), yieldAt && yieldAt < 1.4 * Math.max(...vals.map(Math.abs)) ? yieldAt : 0) * 1.12;
  const X = symmetric ? (v) => (L + R) / 2 + (v / mx) * ((R - L) / 2) : (v) => L + (v / mx) * (R - L);
  const x0 = X(0);
  g.appendChild(el('text', { x: (L + R) / 2, y: 14, 'text-anchor': 'middle', 'font-weight': 700 }, `${title} (${unit})`));
  g.appendChild(el('line', { x1: x0, x2: x0, y1: T, y2: B, class: 'axis' }));
  g.appendChild(el('line', { x1: L, x2: R, y1: B, y2: B, class: 'grid' }));
  g.appendChild(el('line', { x1: L, x2: R, y1: Y(0), y2: Y(0), class: 'grid' }));
  const pts = data.map((p) => `${X(p[key]).toFixed(1)},${Y(p.y).toFixed(1)}`);
  g.appendChild(el('polygon', { points: `${x0},${Y(data[0].y)} ${pts.join(' ')} ${x0},${Y(data[data.length - 1].y)}`, fill: color, opacity: 0.2 }));
  g.appendChild(el('polyline', { points: pts.join(' '), fill: 'none', stroke: color, 'stroke-width': 2.2, 'stroke-linejoin': 'round' }));
  if (yieldAt && yieldAt <= mx) {
    g.appendChild(el('line', { x1: X(yieldAt), x2: X(yieldAt), y1: T, y2: B, stroke: 'var(--bad)', 'stroke-width': 1.5, 'stroke-dasharray': '5 3' }));
    g.appendChild(el('text', { x: X(yieldAt) - 3, y: B - 6, 'text-anchor': 'end', fill: 'var(--bad)' }, `luluh ${YIELD}`));
  }
  // penanda y terpilih
  const near = data.reduce((a, b) => (Math.abs(b.y - yMark) < Math.abs(a.y - yMark) ? b : a));
  g.appendChild(el('line', { x1: L, x2: R, y1: Y(yMark), y2: Y(yMark), stroke: 'var(--text)', 'stroke-width': 1, 'stroke-dasharray': '2 3' }));
  g.appendChild(el('circle', { cx: X(near[key]), cy: Y(yMark), r: 5, fill: color, stroke: 'var(--bg)', 'stroke-width': 2 }));
  g.appendChild(el('text', { x: Math.min(R, X(near[key]) + 8), y: Y(yMark) - 6, fill: color, 'font-weight': 700 }, fmt(near[key], 1)));
  if (symmetric) {
    g.appendChild(el('text', { x: L, y: B + 14, class: 'muted' }, 'tekan'));
    g.appendChild(el('text', { x: R, y: B + 14, 'text-anchor': 'end', class: 'muted' }, 'tarik'));
  }
  g.appendChild(el('text', { x: 6, y: T + 4, class: 'muted' }, 'atas'));
  g.appendChild(el('text', { x: 6, y: B, class: 'muted' }, 'bawah'));
}

/* ---------- Bagian 1 ---------- */
let curPoint = { sigma: 0, tau: 0 };

function critLabel(best, hw) {
  const h = st.d.h;
  if (Math.abs(best.y) >= h / 2 - 1.2) return 'serat terluar';
  if (Math.abs(best.y) < 1.2) return 'sumbu netral';
  if (st.shape === 'isec' && Math.abs(Math.abs(best.y) - hw / 2) < 1.2) return 'sambungan badan–sayap';
  return 'titik di antaranya';
}

function render() {
  $('dims').querySelectorAll('input').forEach((i) => { $('o_' + i.dataset.k).textContent = `${i.value} mm`; });
  const h = st.d.h;
  if (!validDims()) {
    $('results').innerHTML = '<div class="alert">Dimensi tidak valid: tebal sayap atau badan terlalu besar dibanding tinggi atau lebar.</div>';
    return;
  }
  const ys = $('y');
  ys.min = String(-h / 2); ys.max = String(h / 2);
  if (+ys.value > h / 2) ys.value = String(h / 2);
  if (+ys.value < -h / 2) ys.value = String(-h / 2);
  const yMark = +ys.value;
  const M = +$('M').value * 1e6; const V = +$('V').value * 1e3;
  $('Mo').textContent = `${fmt(M / 1e6, 0)} kN·m`; $('Vo').textContent = `${fmt(V / 1e3, 0)} kN`; $('yo').textContent = `${fmt(yMark, 0)} mm`;

  const data = profile(st.shape, st.d, M, V, 240);
  const p = props(st.shape, st.d);
  const hw = st.shape === 'isec' ? h - 2 * st.d.tf : 0;
  drawSection($('svgSec'), yMark);
  const maxVm = Math.max(...data.map((q) => q.vm));
  drawProfile($('svgSig'), data, 'sigma', { color: 'var(--blue)', title: 'Tegangan lentur σ', unit: 'MPa', yMark, symmetric: true });
  drawProfile($('svgTau'), data, 'tau', { color: 'var(--good)', title: 'Tegangan geser τ', unit: 'MPa', yMark, symmetric: false });
  drawProfile($('svgVm'), data, 'vm', { color: 'var(--accent)', title: 'Von Mises σv', unit: 'MPa', yMark, symmetric: false, yieldAt: YIELD });

  const sigma = bendingAt(st.shape, st.d, M, yMark);
  const tau = shearAt(st.shape, st.d, V, yMark);
  curPoint = { sigma, tau };
  const pr = principal(sigma, 0, tau);
  const vm = vonMises(sigma, tau);
  const best = data.reduce((a, b) => (b.vm > a.vm ? b : a));
  const maxTau = Math.max(...data.map((q) => q.tau));
  $('results').innerHTML = [
    ['σ di y terpilih', fmt(sigma, 1), 'MPa (+ tarik, − tekan)'],
    ['τ di y terpilih', fmt(tau, 1), 'MPa'],
    ['Von Mises di y terpilih', fmt(vm, 1), `MPa · ${fmt((vm / YIELD) * 100, 0)}% dari ${YIELD}`],
    ['σ₁ dan σ₂', `${fmt(pr.s1, 0)} / ${fmt(pr.s2, 0)}`, 'MPa (tegangan utama)'],
    ['σ maks (serat terluar)', fmt(M / p.W, 1), `MPa = M/W, W = ${fmt(p.W, 0)} mm³`],
    ['τ maks', fmt(maxTau, 1), st.shape === 'rect' ? `MPa (1,5·V/A = ${fmt((1.5 * V) / p.A, 1)})` : 'MPa (di sumbu netral)'],
  ].map(([k, v, u]) => `<div class="stat"><div class="k">${k}</div><div class="v">${v}</div><div class="u">${u}</div></div>`).join('');
  const lbl = critLabel(best, hw);
  const over = best.vm > YIELD;
  $('critMsg').innerHTML = `Titik kritis (von Mises terbesar): <b>${lbl}</b>, ${fmt(best.vm, 1)} MPa, atau <b style="color:${over ? 'var(--bad)' : 'var(--good)'}">${fmt((best.vm / YIELD) * 100, 0)}%</b> dari luluh S355.${over ? ' Sudah melewati luluh.' : ''}`;
  renderWeld(V);
}

/* ---------- Bagian 3: las badan-sayap ---------- */
function renderWeld(V) {
  const isI = st.shape === 'isec';
  $('weldBox').style.display = isI ? '' : 'none';
  $('weldNeed').innerHTML = isI ? '' : '<div class="alert">Bagian ini memakai profil I las. Pilih "Profil I las" pada bagian 1.</div>';
  if (!isI) return;
  const grade = $('grade').value;
  const fvwd = weldDesignStrength(grade);
  const { q, Qf, I } = webFlangeShearFlow(st.d, V);
  const aReq = requiredThroat(q, fvwd, 2);
  const zReq = aReq * Math.SQRT2;
  const z = +$('zw').value;
  $('zwo').textContent = `${fmt(z, 1)} mm`;
  const a = z / Math.SQRT2;
  const capPerMm = 2 * fvwd * a;
  const util = q > 0 ? q / capPerMm : 0;
  $('weldRes').innerHTML = [
    ['Aliran geser q', fmt(q, 1), 'N/mm'],
    ['Throat perlu per las', fmt(aReq, 2), 'mm (dua las)'],
    ['Leg perlu z', fmt(zReq, 2), 'mm'],
    [`Pemanfaatan leg ${fmt(z, 1)} mm`, `${fmt(util * 100, 0)}%`, `kapasitas ${fmt(capPerMm, 0)} N/mm`],
  ].map(([k, v, u]) => `<div class="stat"><div class="k">${k}</div><div class="v">${v}</div><div class="u">${u}</div></div>`).join('');
  $('wbar').style.width = `${Math.min(util, 1.2) / 1.2 * 100}%`;
  $('wbar').style.background = util <= 0.8 ? 'var(--good)' : util <= 1 ? 'var(--warn)' : 'var(--bad)';
  const minNote = a < 3 ? ' Throat kurang dari 3 mm, biasanya tidak dianjurkan untuk las struktural.' : '';
  $('weldMsg').innerHTML = util <= 1
    ? `Leg ${fmt(z, 1)} mm cukup (${fmt(util * 100, 0)}%).${aReq < 3 ? ' Throat perlu hasil hitungan di bawah 3 mm, jadi ukuran minimum yang dianjurkan (throat 3 mm) yang sebenarnya menentukan.' : ''}${minNote}`
    : `<span style="color:var(--bad)">Leg ${fmt(z, 1)} mm tidak cukup.</span> Perlu leg minimal ${fmt(zReq, 2)} mm.${minNote}`;
  $('weldSteps').innerHTML = [
    `<b>Momen pertama luas sayap terhadap sumbu netral.</b><span class="eq">Qsayap = bf · tf · (h − tf)/2 = ${fmt(st.d.bf, 0)} · ${fmt(st.d.tf, 0)} · ${fmt((st.d.h - st.d.tf) / 2, 1)} = ${fmt(Qf, 0)} mm³</span>`,
    `<b>Aliran geser.</b><span class="eq">q = V · Qsayap / I = ${fmt(V, 0)} · ${fmt(Qf, 0)} / ${fmt(I, 0)} = ${fmt(q, 1)} N/mm</span>`,
    `<b>Kuat geser rancangan las</b> (${grade}, metode sederhana EN 1993-1-8).<span class="eq">fvw,d = fu / (√3 · βw · γM2) = ${fmt(fvwd, 1)} N/mm²</span>`,
    `<b>Throat yang diperlukan</b> untuk dua las.<span class="eq">a = q / (2 · fvw,d) = ${fmt(q, 1)} / (2 · ${fmt(fvwd, 1)}) = ${fmt(aReq, 2)} mm,  leg z = a · √2 = ${fmt(zReq, 2)} mm</span>`,
  ].map((t) => `<li>${t}</li>`).join('');
}

/* ---------- Bagian 2: Mohr ---------- */
function renderMohr() {
  const sx = +$('sx').value; const sy = +$('sy').value; const tx = +$('tx').value;
  $('sxo').textContent = `${fmt(sx, 0)} MPa`; $('syo').textContent = `${fmt(sy, 0)} MPa`; $('txo').textContent = `${fmt(tx, 0)} MPa`;
  const pr = principal(sx, sy, tx);
  const vm = vonMisesPlane(sx, sy, tx);
  const tr = tresca(sx, sy, tx);
  const svg = $('svgMohr');
  svg.innerHTML = '';
  const g = el('g');
  svg.appendChild(g);
  const lo = Math.min(pr.s2, sx, sy, 0); const hi = Math.max(pr.s1, sx, sy, 0);
  const pad = 30;
  const sc = Math.min((420 - 2 * pad - 20) / Math.max(hi - lo, 1), (260 - 2 * 40) / Math.max(2 * pr.radius, 1), 1.6);
  const x0 = pad + 10 - lo * sc; // piksel untuk σ = 0
  const yc = 130; // τ = 0
  const X = (s) => x0 + s * sc; const Y = (t) => yc - t * sc;
  g.appendChild(el('line', { x1: 10, x2: 410, y1: yc, y2: yc, class: 'axis' }));
  g.appendChild(el('line', { x1: X(0), x2: X(0), y1: 10, y2: 250, class: 'axis' }));
  g.appendChild(el('text', { x: 408, y: yc - 5, 'text-anchor': 'end', class: 'muted' }, 'σ'));
  g.appendChild(el('text', { x: X(0) + 5, y: 20, class: 'muted' }, 'τ'));
  g.appendChild(el('circle', { cx: X(pr.center), cy: yc, r: pr.radius * sc, fill: 'var(--accent)', opacity: 0.12, stroke: 'var(--accent)', 'stroke-width': 2 }));
  g.appendChild(el('line', { x1: X(sx), y1: Y(tx), x2: X(sy), y2: Y(-tx), stroke: 'var(--text)', 'stroke-width': 1.5, 'stroke-dasharray': '4 3' }));
  const dot = (s, t, label, color, dx = 6, dy = -6) => {
    g.appendChild(el('circle', { cx: X(s), cy: Y(t), r: 4.5, fill: color }));
    g.appendChild(el('text', { x: X(s) + dx, y: Y(t) + dy, fill: color, 'font-weight': 700 }, label));
  };
  dot(sx, tx, `(σx, τxy)`, 'var(--text)');
  dot(sy, -tx, `(σy, −τxy)`, 'var(--text)', 6, 14);
  dot(pr.s1, 0, `σ₁ = ${fmt(pr.s1, 0)}`, 'var(--accent)', 6, -8);
  dot(pr.s2, 0, `σ₂ = ${fmt(pr.s2, 0)}`, 'var(--accent)', 2, 18); // di bawah sumbu, ke kanan titik: tidak terpotong di tepi kiri
  $('mohrRes').innerHTML = [
    ['σ₁ (utama terbesar)', fmt(pr.s1, 1), 'MPa'],
    ['σ₂ (utama terkecil)', fmt(pr.s2, 1), 'MPa'],
    ['τ maks bidang = jari-jari', fmt(pr.radius, 1), 'MPa'],
    ['Von Mises', fmt(vm, 1), 'MPa'],
    ['Tresca', fmt(tr, 1), `MPa · ${vm > 0 ? fmt(tr / vm, 2) : '–'}× von Mises`],
  ].map(([k, v, u]) => `<div class="stat"><div class="k">${k}</div><div class="v">${v}</div><div class="u">${u}</div></div>`).join('');
  const ratio = vm / YIELD;
  $('mbar').style.width = `${Math.min(ratio, 1.2) / 1.2 * 100}%`;
  $('mbar').style.background = ratio <= 0.6 ? 'var(--good)' : ratio <= 1 ? 'var(--warn)' : 'var(--bad)';
  $('mohrMsg').innerHTML = `Von Mises ${fmt(vm, 1)} MPa = <b style="color:${ratio <= 1 ? 'var(--good)' : 'var(--bad)'}">${fmt(ratio * 100, 0)}%</b> dari luluh S355 (${YIELD} MPa).`;
}

/* ---------- Pengikatan ---------- */
$('shape').addEventListener('change', () => { st.shape = $('shape').value; buildDims(); render(); });
['M', 'V', 'y', 'grade', 'zw'].forEach((id) => $(id).addEventListener('input', render));
['sx', 'sy', 'tx'].forEach((id) => $(id).addEventListener('input', renderMohr));
$('importBtn').addEventListener('click', () => {
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  $('sx').value = String(Math.round(clamp(curPoint.sigma, -300, 400) / 5) * 5);
  $('sy').value = '0';
  $('tx').value = String(Math.round(clamp(curPoint.tau, -250, 250) / 5) * 5);
  renderMohr();
});
buildDims();
render();
renderMohr();

mountQuiz($('quiz'), [
  {
    q: 'Pada balok yang melentur, di mana tegangan lentur σ terbesar?',
    options: ['Di sumbu netral', 'Di serat terluar (paling jauh dari sumbu netral)', 'Merata di seluruh penampang'],
    answer: 1,
    why: 'σ = M·y/I sebanding dengan jarak y dari sumbu netral. Nol di sumbu netral, maksimum di serat terluar, sebesar M/W.',
  },
  {
    q: 'Penampang persegi panjang menerima geser V. Tegangan geser maksimumnya dibanding rata-rata V/A adalah...',
    options: ['Sama', '1,5 kali, di sumbu netral', '2 kali, di serat terluar'],
    answer: 1,
    why: 'Tegangan geser pada persegi panjang berbentuk parabola: nol di serat terluar dan τmaks = 1,5·V/A di sumbu netral.',
  },
  {
    q: 'Pada profil I, siapa yang memikul hampir seluruh gaya geser?',
    options: ['Sayap', 'Badan', 'Dibagi rata sayap dan badan'],
    answer: 1,
    why: 'Sayap tipis relatif terhadap lebarnya dan menyumbang sebagian besar kekakuan lentur, sedangkan geser terkonsentrasi di badan. Dalam modul ini badan memikul lebih dari 90% geser.',
  },
  {
    q: 'Titik pada sebuah elemen mengalami geser murni τ = 100 MPa (σ = 0). Von Mises-nya...',
    options: ['100 MPa', 'Sekitar 173 MPa (√3 · τ)', '300 MPa'],
    answer: 1,
    why: 'σv = √(σ² + 3τ²) = √3 · 100 ≈ 173 MPa. Karena itu geser murni lebih ringan daripada tarik murni dengan nilai yang sama.',
  },
  {
    q: 'Ukuran las yang menyambung badan ke sayap girder terutama ditentukan oleh...',
    options: ['Momen lentur M', 'Gaya geser V (aliran geser q = V·Q/I)', 'Berat las'],
    answer: 1,
    why: 'Las badan–sayap menahan aliran geser antara sayap dan badan. Momen menentukan ukuran sayap, sedangkan ukuran las ditentukan oleh V.',
  },
  {
    q: 'Kontur von Mises di SolidWorks menampilkan 300 MPa di suatu titik. Apa yang TIDAK bisa kamu simpulkan dari angka itu saja?',
    options: ['Seberapa dekat titik itu dengan luluh', 'Apakah titik itu sedang tertarik atau tertekan', 'Bahwa tegangannya tidak nol'],
    answer: 1,
    why: 'Von Mises selalu positif dan menggabungkan semua komponen tegangan menjadi satu angka. Tanda tarik atau tekan terbaca dari tegangan utama σ₁ dan σ₂.',
  },
]);
