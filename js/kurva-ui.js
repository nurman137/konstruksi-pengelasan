import { MATERIALS, sampleCurve, stressAt, keyPoints, stateAt, unload, tensileBar } from './material.js';
import { $, fmt, mountQuiz } from './ui.js';

const NS = 'http://www.w3.org/2000/svg';
const el = (name, attrs = {}, text) => {
  const e = document.createElementNS(NS, name);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  if (text !== undefined) e.textContent = text;
  return e;
};

const matSel = $('mat');
const cmpSel = $('cmp');
matSel.innerHTML = Object.entries(MATERIALS).map(([id, m]) => `<option value="${id}">${m.name}</option>`).join('');
cmpSel.innerHTML = '<option value="">Tanpa pembanding</option>' + Object.entries(MATERIALS).map(([id, m]) => `<option value="${id}">${m.name}</option>`).join('');
matSel.value = 'S355';

const cache = {};
const curve = (id) => (cache[id] ||= sampleCurve(MATERIALS[id]));

const W = 420; const H = 300;
const L = 52; const R = 404; const T = 16; const B = 252;

const niceStep = (max, n = 5) => {
  const raw = max / n;
  const p = 10 ** Math.floor(Math.log10(raw));
  const f = raw / p;
  return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * p;
};

function epsMax() {
  if ($('view').value === 'zoom') return 0.01;
  const ids = [matSel.value, cmpSel.value].filter(Boolean);
  return Math.max(...ids.map((id) => curve(id)[curve(id).length - 1].eps)) * 1.05;
}

function syncSlider() {
  const s = $('eps');
  const xm = epsMax();
  s.max = String(Math.round(xm * 10000)); // satuan 0,01%
  const own = curve(matSel.value);
  const fracture = own[own.length - 1].eps;
  if (+s.value > +s.max) s.value = s.max;
  return Math.min(+s.value / 10000, fracture);
}

function render() {
  const id = matSel.value;
  const m = MATERIALS[id];
  const pts = curve(id);
  const xm = epsMax();
  const eps = syncSlider();
  const k = keyPoints(m, pts);
  const ids = [id, cmpSel.value].filter(Boolean);
  const ym = Math.max(...ids.map((i) => MATERIALS[i].Rm)) * 1.25; // ruang di atas untuk legenda
  const X = (e) => L + (e / xm) * (R - L);
  const Y = (s) => B - (s / ym) * (B - T);

  const svg = $('plot');
  svg.innerHTML = '';
  const g = el('g');
  svg.appendChild(g);

  // sumbu dan grid
  const sx = niceStep(xm * 100);
  for (let v = 0; v <= xm * 100 + 1e-9; v += sx) {
    g.appendChild(el('line', { x1: X(v / 100), x2: X(v / 100), y1: T, y2: B, class: 'grid' }));
    g.appendChild(el('text', { x: X(v / 100), y: B + 14, 'text-anchor': 'middle', class: 'muted' }, `${fmt(v, v < 1 ? 1 : 0)}`));
  }
  const sy = niceStep(ym);
  for (let v = 0; v <= ym + 1e-9; v += sy) {
    g.appendChild(el('line', { x1: L, x2: R, y1: Y(v), y2: Y(v), class: 'grid' }));
    g.appendChild(el('text', { x: L - 6, y: Y(v) + 4, 'text-anchor': 'end', class: 'muted' }, `${v}`));
  }
  g.appendChild(el('line', { x1: L, x2: R, y1: B, y2: B, class: 'axis' }));
  g.appendChild(el('line', { x1: L, x2: L, y1: T, y2: B, class: 'axis' }));
  g.appendChild(el('text', { x: (L + R) / 2, y: B + 32, 'text-anchor': 'middle', class: 'muted' }, 'Regangan ε (%)'));
  g.appendChild(el('text', { x: 12, y: (T + B) / 2, 'text-anchor': 'middle', class: 'muted', transform: `rotate(-90 12 ${(T + B) / 2})` }, 'Tegangan σ (MPa)'));

  const path = (p, color, width, dash) => {
    const clipped = p.filter((q) => q.eps <= xm);
    const last = p.find((q) => q.eps > xm);
    if (last) clipped.push({ eps: xm, sigma: stressAt(p, xm) });
    const d = clipped.map((q, i) => `${i ? 'L' : 'M'}${X(q.eps).toFixed(1)},${Y(q.sigma).toFixed(1)}`).join(' ');
    const e = el('path', { d, fill: 'none', stroke: color, 'stroke-width': width, 'stroke-linejoin': 'round' });
    if (dash) e.setAttribute('stroke-dasharray', dash);
    g.appendChild(e);
  };

  if (cmpSel.value && cmpSel.value !== id) {
    path(curve(cmpSel.value), 'var(--blue)', 2, '6 3');
    g.appendChild(el('text', { x: L + 8, y: T + 12, 'text-anchor': 'start', fill: 'var(--blue)', 'font-weight': 700 }, `--- ${MATERIALS[cmpSel.value].short}`));
  }
  path(pts, 'var(--accent)', 3);
  g.appendChild(el('text', { x: L + 8, y: T + (cmpSel.value ? 28 : 12), 'text-anchor': 'start', fill: 'var(--accent)', 'font-weight': 700 }, `— ${m.short}`));

  // titik penting
  const mark = (p, label, dy) => {
    if (p.eps > xm) return;
    g.appendChild(el('circle', { cx: X(p.eps), cy: Y(p.sigma), r: 4, fill: 'var(--text)' }));
    g.appendChild(el('text', { x: X(p.eps) + 6, y: Y(p.sigma) + dy, class: 'muted' }, label));
  };
  mark(k.yield, `${m.type === 'plateau' ? 'Re' : 'Rp0,2'} = ${fmt(m.Re, 0)}`, 14);
  mark(k.rm, `Rm = ${fmt(m.Rm, 0)}`, -8);
  if (k.fracture.eps <= xm) {
    g.appendChild(el('text', { x: X(k.fracture.eps) - 4, y: Y(k.fracture.sigma) - 6, 'text-anchor': 'end', class: 'muted' }, '× patah'));
  }

  // titik saat ini dan jalur beban dilepas
  const u = unload(m, pts, eps);
  const px = X(eps); const py = Y(u.sigma);
  g.appendChild(el('line', { x1: px, y1: py, x2: X(u.permanent), y2: B, stroke: 'var(--good)', 'stroke-width': 2, 'stroke-dasharray': '5 3' }));
  if (u.permanent * 100 > 0.01 && u.permanent <= xm) {
    g.appendChild(el('circle', { cx: X(u.permanent), cy: B, r: 4, fill: 'var(--good)' }));
  }
  g.appendChild(el('circle', { cx: px, cy: py, r: 6, fill: 'var(--accent)', stroke: 'var(--bg)', 'stroke-width': 2 }));

  // hasil
  $('epso').textContent = `${fmt(eps * 100, 2)}%`;
  const st = stateAt(m, pts, eps);
  $('results').innerHTML = [
    ['Tegangan σ', fmt(u.sigma, 0), 'MPa'],
    ['Regangan total ε', fmt(eps * 100, 2), '%'],
    ['Regangan sisa bila dilepas', fmt(u.permanent * 100, 2), '% (ε − σ/E)'],
    ['Modulus elastisitas E', fmt(m.E / 1000, 0), 'GPa'],
  ].map(([kk, v, un]) => `<div class="stat"><div class="k">${kk}</div><div class="v">${v}</div><div class="u">${un}</div></div>`).join('');
  const color = { elastis: 'var(--good)', plastis: 'var(--warn)', necking: 'var(--bad)', patah: 'var(--bad)' }[st.id];
  $('stateMsg').innerHTML = `Keadaan: <b style="color:${color}">${st.label}</b>. ${
    st.id === 'elastis' ? 'Jika dilepas, batang kembali ke panjang awal (regangan sisa nol).'
    : st.id === 'plastis' ? `Jika dilepas, batang tidak kembali sepenuhnya: tersisa ${fmt(u.permanent * 100, 2)}% regangan permanen.`
    : st.id === 'necking' ? 'Tegangan teknik sudah turun dari Rm karena penampang menyempit di satu tempat.'
    : 'Batang putus.'}`;
  $('matNote').textContent = `${m.name}: E = ${fmt(m.E / 1000, 0)} GPa, ${m.type === 'plateau' ? 'Re' : 'Rp0,2'} = ${fmt(m.Re, 0)} MPa, Rm = ${fmt(m.Rm, 0)} MPa, regangan patah ≈ ${fmt(m.A * 100, 0)}%. ${m.note}`;

  renderBar();
}

/* ---------- Batang tarik ---------- */
function renderBar() {
  const m = MATERIALS[matSel.value];
  const F = +$('bF').value; const A = +$('bA').value; const Lb = +$('bL').value;
  $('bFo').textContent = `${fmt(F, 0)} kN`; $('bAo').textContent = `${fmt(A, 0)} mm²`; $('bLo').textContent = `${fmt(Lb, 0)} mm`;
  const r = tensileBar(m, { F, A, L: Lb });
  const ref = m.type === 'plateau' ? 'Re' : 'Rp0,2';
  $('barRes').innerHTML = [
    ['Tegangan σ = F / A', fmt(r.sigma, 1), 'MPa'],
    ['Pemanfaatan σ / ' + ref, `${fmt(r.util * 100, 0)}%`, `dari ${fmt(m.Re, 0)} MPa`],
    ['Perpanjangan ΔL', r.yielded ? '–' : fmt(r.dL, 3), r.yielded ? 'Hooke tidak berlaku' : 'mm'],
  ].map(([kk, v, un]) => `<div class="stat"><div class="k">${kk}</div><div class="v">${v}</div><div class="u">${un}</div></div>`).join('');
  const bar = $('barBar');
  bar.style.width = `${Math.min(r.util, 1.2) / 1.2 * 100}%`;
  bar.style.background = r.util <= 0.6 ? 'var(--good)' : r.util <= 1 ? 'var(--warn)' : 'var(--bad)';
  $('barMsg').innerHTML = r.yielded
    ? `<b style="color:var(--bad)">Sudah melewati luluh.</b> Rumus ΔL = σ·L/E hanya berlaku di daerah elastis. Perpanjangan sebenarnya lebih besar dan sebagian permanen. FEM linear akan tetap memberi angka, tetapi angkanya tidak bisa dipercaya.`
    : r.util > 0.6
      ? `Masih elastis, tetapi sudah ${fmt(r.util * 100, 0)}% dari batas luluh. Tanpa faktor keamanan memadai, ini terlalu dekat.`
      : `Masih elastis dengan cadangan memadai (${fmt(r.util * 100, 0)}% dari batas luluh).`;
  $('barSteps').innerHTML = [
    `<b>Tegangan.</b> Ubah kN ke N dulu.<span class="eq">σ = F / A = ${fmt(F * 1000, 0)} N / ${fmt(A, 0)} mm² = ${fmt(r.sigma, 1)} MPa</span>`,
    `<b>Regangan (hukum Hooke).</b><span class="eq">ε = σ / E = ${fmt(r.sigma, 1)} / ${fmt(m.E, 0)} = ${fmt(r.eps, 6)}</span>`,
    `<b>Perpanjangan.</b><span class="eq">ΔL = ε · L = ${fmt(r.eps, 6)} · ${fmt(Lb, 0)} = ${fmt(r.dL, 3)} mm</span>${r.yielded ? 'Langkah ini tidak sah karena σ melewati luluh.' : ''}`,
  ].map((t) => `<li>${t}</li>`).join('');
}

['input', 'change'].forEach((ev) => {
  [matSel, cmpSel, $('view'), $('eps')].forEach((e) => e.addEventListener(ev, render));
  ['bF', 'bA', 'bL'].forEach((i) => $(i).addEventListener(ev, renderBar));
});
// tampilan diganti → slider mulai dari awal agar tidak melompat
$('view').addEventListener('change', () => { $('eps').value = '0'; render(); });
matSel.addEventListener('change', () => { $('eps').value = '0'; render(); });
render();

mountQuiz($('quiz'), [
  {
    q: 'Batang baja dan batang aluminium menerima tegangan sama, 100 MPa, keduanya masih elastis. Regangan aluminium sekitar...',
    options: ['Sama dengan baja', '3 kali regangan baja', '1/3 regangan baja'],
    answer: 1,
    why: 'ε = σ/E. E aluminium (70 GPa) sepertiga E baja (210 GPa), jadi regangannya tiga kali lipat. Karena itu balok aluminium lebih mudah melendut.',
  },
  {
    q: 'Batang S355 ditarik sampai regangan 5% lalu bebannya dilepas. Yang terjadi...',
    options: ['Kembali persis ke panjang semula', 'Tersisa regangan permanen sekitar 5% dikurangi bagian elastisnya', 'Langsung putus'],
    answer: 1,
    why: 'Di daerah plastis, jalur turun sejajar garis elastis dan berhenti di regangan sisa ε − σ/E. Bagian elastis (σ/E) pulih, sisanya permanen. Coba dengan slider.',
  },
  {
    q: 'Hasil FEM statis linear di SolidWorks menunjukkan tegangan von Mises 480 MPa pada baja S355 (Re = 355 MPa). Kesimpulan yang tepat...',
    options: ['Aman, karena masih di bawah Rm = 510 MPa', 'Hasil tidak valid: bahan sudah luluh, jadi desain atau analisisnya perlu ditinjau ulang', 'Aman, karena FEM selalu benar'],
    answer: 1,
    why: 'FEM linear tidak mengenal luluh, jadi angka 480 MPa hanyalah ekstrapolasi garis lurus. Pada bahan sebenarnya, daerah itu sudah luluh dan tegangan menyebar ulang. Bandingkan dengan Re, bukan Rm.',
  },
  {
    q: 'Mengapa baja S690 dan aluminium memakai Rp0,2, bukan titik luluh biasa?',
    options: ['Karena kurvanya tidak punya dataran luluh yang jelas', 'Karena bahannya lebih lunak', 'Karena tidak bisa ditarik'],
    answer: 0,
    why: 'Tanpa dataran luluh, tidak ada titik tegas untuk dibaca. Maka luluh didefinisikan sebagai tegangan yang meninggalkan 0,2% regangan sisa bila dilepas.',
  },
  {
    q: 'Mengapa HAZ pada sambungan las aluminium 6082-T6 perlu mendapat perhatian khusus?',
    options: ['Karena menjadi lebih kuat', 'Karena panas las menurunkan kekuatan paduan di zona itu secara nyata', 'Karena E-nya naik'],
    answer: 1,
    why: 'Perlakuan panas T6 hilang di dekat las, sehingga luluh dan Rm turun hingga sekitar separuh. Sambungan sering gagal di HAZ, bukan di las atau logam induk. Pilih bahan "di HAZ" untuk melihat kurvanya.',
  },
]);
