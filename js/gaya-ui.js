import { components, resultant, seesaw, balanceDistance } from './gaya.js';
import { $, fmt, mountQuiz } from './ui.js';

const NS = 'http://www.w3.org/2000/svg';
const el = (name, attrs = {}, text) => {
  const e = document.createElementNS(NS, name);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  if (text !== undefined) e.textContent = text;
  return e;
};

/** Panah dari (x1,y1) ke (x2,y2) di koordinat layar. */
function arrow(g, x1, y1, x2, y2, color, width = 3, dash) {
  const len = Math.hypot(x2 - x1, y2 - y1);
  if (len < 2) return;
  const ux = (x2 - x1) / len;
  const uy = (y2 - y1) / len;
  const hs = Math.min(10, len * 0.4);
  const bx = x2 - ux * hs;
  const by = y2 - uy * hs;
  const line = el('line', { x1, y1, x2: bx, y2: by, stroke: color, 'stroke-width': width });
  if (dash) line.setAttribute('stroke-dasharray', dash);
  g.appendChild(line);
  g.appendChild(el('polygon', { points: `${x2},${y2} ${bx - uy * hs * 0.5},${by + ux * hs * 0.5} ${bx + uy * hs * 0.5},${by - ux * hs * 0.5}`, fill: color }));
}

const CX = 180;
const CY = 130;

function axes(g) {
  g.appendChild(el('line', { x1: 20, x2: 340, y1: CY, y2: CY, class: 'axis' }));
  g.appendChild(el('line', { x1: CX, x2: CX, y1: 10, y2: 250, class: 'axis' }));
  g.appendChild(el('text', { x: 336, y: CY - 6, class: 'muted' }, 'x'));
  g.appendChild(el('text', { x: CX + 6, y: 20, class: 'muted' }, 'y'));
}

/* ---------- 1. Komponen gaya ---------- */
const v = { F: $('f1'), a: $('a1') };
function renderVec() {
  const F = +v.F.value;
  const deg = +v.a.value;
  $('f1o').textContent = `${fmt(F, 0)} kN`;
  $('a1o').textContent = `${fmt(deg, 0)}°`;
  const c = components(F, deg);
  const s = 1.2;
  const svg = $('svgVec');
  svg.innerHTML = '';
  const g = el('g');
  svg.appendChild(g);
  axes(g);
  const tx = CX + c.x * s;
  const ty = CY - c.y * s;
  arrow(g, CX, CY, tx, CY, 'var(--blue)', 2.5, '5 3');
  arrow(g, tx, CY, tx, ty, 'var(--blue)', 2.5, '5 3');
  arrow(g, CX, CY, tx, ty, 'var(--accent)', 3.5);
  g.appendChild(el('text', { x: (CX + tx) / 2 - 14, y: CY + (c.y >= 0 ? 16 : -8), fill: 'var(--blue)', 'font-weight': 700 }, `Fx = ${fmt(c.x, 1)}`));
  g.appendChild(el('text', { x: tx + (c.x >= 0 ? 6 : -64), y: (CY + ty) / 2, fill: 'var(--blue)', 'font-weight': 700 }, `Fy = ${fmt(c.y, 1)}`));
  g.appendChild(el('text', { x: tx + 8, y: ty - 8, fill: 'var(--accent)', 'font-weight': 700 }, `F = ${fmt(F, 0)} kN`));
  $('stepsVec').innerHTML = [
    `<b>Komponen mendatar.</b> Gaya dikali kosinus sudut.<span class="eq">Fx = F · cos θ = ${fmt(F, 0)} · cos ${fmt(deg, 0)}° = ${fmt(c.x, 2)} kN</span>`,
    `<b>Komponen tegak.</b> Gaya dikali sinus sudut.<span class="eq">Fy = F · sin θ = ${fmt(F, 0)} · sin ${fmt(deg, 0)}° = ${fmt(c.y, 2)} kN</span>`,
    `<b>Cek.</b> Panjang gabungan kedua komponen harus kembali ke F.<span class="eq">√(Fx² + Fy²) = √(${fmt(c.x, 2)}² + ${fmt(c.y, 2)}²) = ${fmt(Math.hypot(c.x, c.y), 2)} kN</span>`,
  ].map((t) => `<li>${t}</li>`).join('');
}
Object.values(v).forEach((i) => i.addEventListener('input', renderVec));

/* ---------- 2. Resultan ---------- */
const r = { F1: $('rF1'), A1: $('rA1'), F2: $('rF2'), A2: $('rA2') };
function renderRes() {
  const F1 = +r.F1.value; const A1 = +r.A1.value; const F2 = +r.F2.value; const A2 = +r.A2.value;
  $('rF1o').textContent = `${fmt(F1, 0)} kN`; $('rA1o').textContent = `${fmt(A1, 0)}°`;
  $('rF2o').textContent = `${fmt(F2, 0)} kN`; $('rA2o').textContent = `${fmt(A2, 0)}°`;
  const R = resultant([{ F: F1, deg: A1 }, { F: F2, deg: A2 }]);
  const c1 = components(F1, A1);
  const c2 = components(F2, A2);
  const s = 110 / Math.max(F1 + F2, 50); // skala menyesuaikan agar selalu muat
  const svg = $('svgRes');
  svg.innerHTML = '';
  const g = el('g');
  svg.appendChild(g);
  axes(g);
  const p1x = CX + c1.x * s; const p1y = CY - c1.y * s;
  const p2x = p1x + c2.x * s; const p2y = p1y - c2.y * s;
  arrow(g, CX, CY, p1x, p1y, 'var(--blue)', 3);
  arrow(g, p1x, p1y, p2x, p2y, 'var(--good)', 3);
  arrow(g, CX, CY, p2x, p2y, 'var(--accent)', 4);
  g.appendChild(el('text', { x: (CX + p1x) / 2 + 4, y: (CY + p1y) / 2 - 6, fill: 'var(--blue)', 'font-weight': 700 }, 'F₁'));
  g.appendChild(el('text', { x: (p1x + p2x) / 2 + 10, y: (p1y + p2y) / 2 - 4, fill: 'var(--good)', 'font-weight': 700 }, 'F₂'));
  g.appendChild(el('text', { x: (CX + p2x) / 2 - 18, y: (CY + p2y) / 2 + 14, fill: 'var(--accent)', 'font-weight': 700 }, 'R'));
  $('resRes').innerHTML = [
    ['Rx = F₁x + F₂x', fmt(R.Rx, 2), 'kN'],
    ['Ry = F₁y + F₂y', fmt(R.Ry, 2), 'kN'],
    ['Resultan R = √(Rx² + Ry²)', fmt(R.R, 2), 'kN'],
    ['Arah resultan', R.R < 1e-6 ? '–' : fmt(R.deg, 1), R.R < 1e-6 ? 'saling meniadakan' : 'derajat dari sumbu x'],
  ].map(([k, val, u]) => `<div class="stat"><div class="k">${k}</div><div class="v">${val}</div><div class="u">${u}</div></div>`).join('');
}
Object.values(r).forEach((i) => i.addEventListener('input', renderRes));

/* ---------- 3. Jungkat-jungkit ---------- */
const s = { F1: $('sF1'), D1: $('sD1'), F2: $('sF2'), D2: $('sD2') };
function renderSaw() {
  const F1 = +s.F1.value; const d1 = +s.D1.value; const F2 = +s.F2.value; const d2 = +s.D2.value;
  $('sF1o').textContent = `${fmt(F1, 0)} kN`; $('sD1o').textContent = `${fmt(d1, 1)} m`;
  $('sF2o').textContent = `${fmt(F2, 0)} kN`; $('sD2o').textContent = `${fmt(d2, 1)} m`;
  const m = seesaw({ F1, d1, F2, d2 });
  const ang = Math.max(-10, Math.min(10, m.net * 0.05)); // derajat, positif = kanan turun
  const a = (ang * Math.PI) / 180;
  const px = 200; const py = 140; const sc = 34; // px per meter
  const pt = (d, side) => ({ x: px + side * d * sc * Math.cos(a), y: py + side * d * sc * Math.sin(a) });
  const L = pt(5.4, -1); const R = pt(5.4, 1);
  const svg = $('svgSaw');
  svg.innerHTML = '';
  const g = el('g');
  svg.appendChild(g);
  g.appendChild(el('polygon', { points: `${px},${py} ${px - 18},${py + 40} ${px + 18},${py + 40}`, fill: 'var(--muted)', opacity: 0.5 }));
  g.appendChild(el('line', { x1: 20, x2: 380, y1: py + 40, y2: py + 40, class: 'axis' }));
  g.appendChild(el('line', { x1: L.x, y1: L.y, x2: R.x, y2: R.y, stroke: 'var(--text)', 'stroke-width': 6, 'stroke-linecap': 'round' }));
  const p1 = pt(d1, -1); const p2 = pt(d2, 1);
  arrow(g, p1.x, p1.y - 55, p1.x, p1.y - 4, 'var(--blue)', 3.5);
  arrow(g, p2.x, p2.y - 55, p2.x, p2.y - 4, 'var(--accent)', 3.5);
  g.appendChild(el('text', { x: p1.x - 28, y: p1.y - 60, fill: 'var(--blue)', 'font-weight': 700 }, `F₁ = ${fmt(F1, 0)}`));
  g.appendChild(el('text', { x: p2.x - 28, y: p2.y - 60, fill: 'var(--accent)', 'font-weight': 700 }, `F₂ = ${fmt(F2, 0)}`));
  g.appendChild(el('text', { x: (px + p1.x) / 2 - 12, y: py + 24, class: 'muted' }, `d₁ = ${fmt(d1, 1)} m`));
  g.appendChild(el('text', { x: (px + p2.x) / 2 - 12, y: py + 24, class: 'muted' }, `d₂ = ${fmt(d2, 1)} m`));
  g.appendChild(el('circle', { cx: px, cy: py, r: 4, fill: 'var(--text)' }));
  $('resSaw').innerHTML = [
    ['Momen kiri M₁ = F₁ · d₁', fmt(m.M1, 1), 'kN·m'],
    ['Momen kanan M₂ = F₂ · d₂', fmt(m.M2, 1), 'kN·m'],
    ['Reaksi di tumpu', fmt(m.reaction, 1), 'kN (= F₁ + F₂)'],
  ].map(([k, val, u]) => `<div class="stat"><div class="k">${k}</div><div class="v">${val}</div><div class="u">${u}</div></div>`).join('');
  const msg = $('sawMsg');
  if (Math.abs(m.net) < 1e-9) msg.innerHTML = '<b style="color:var(--good)">Seimbang:</b> M₁ = M₂, jadi jumlah momen terhadap tumpu sama dengan nol.';
  else msg.innerHTML = `Belum seimbang: sisi <b>${m.net > 0 ? 'kanan' : 'kiri'}</b> lebih besar momennya (selisih ${fmt(Math.abs(m.net), 1)} kN·m), jadi sisi itu turun.`;
}
Object.values(s).forEach((i) => i.addEventListener('input', renderSaw));

/* ---------- 4. Soal berlatih ---------- */
let ch = null;
function newChallenge() {
  const pickOf = (a) => a[Math.floor(Math.random() * a.length)];
  const F1 = pickOf([20, 30, 40, 60, 80]);
  const d1 = pickOf([1, 1.5, 2, 3, 4]);
  const F2 = pickOf([10, 20, 30, 40]);
  ch = { F1, d1, F2, ans: balanceDistance({ F1, d1, F2 }) };
  $('chText').innerHTML = `Beban kiri <b>${F1} kN</b> berjarak <b>${d1} m</b> dari tumpu. Beban kanan <b>${F2} kN</b>. Pada jarak berapa dari tumpu beban kanan harus diletakkan agar jungkat-jungkit seimbang?`;
  $('chAns').value = '';
  $('chFb').textContent = '';
}
$('chNew').addEventListener('click', newChallenge);
$('chAns').addEventListener('input', () => {
  const val = parseFloat(String($('chAns').value).replace(',', '.'));
  const fb = $('chFb');
  if (!Number.isFinite(val)) { fb.textContent = ''; return; }
  if (Math.abs(val - ch.ans) / ch.ans <= 0.01) {
    fb.innerHTML = `<b style="color:var(--good)">Benar.</b> F₁·d₁ = ${ch.F1}·${ch.d1} = ${fmt(ch.F1 * ch.d1, 1)} kN·m, dan d₂ = ${fmt(ch.F1 * ch.d1, 1)} / ${ch.F2} = ${fmt(ch.ans, 2)} m.`;
  } else {
    fb.innerHTML = '<span style="color:var(--bad)">Belum tepat.</span> Hitung momen kiri dulu (F₁ · d₁), lalu bagi dengan F₂.';
  }
});

renderVec(); renderRes(); renderSaw(); newChallenge();

mountQuiz($('quiz'), [
  {
    q: 'Gaya 100 kN bekerja miring 30° dari horizontal. Komponen tegaknya (Fy)...',
    options: ['100 · cos 30° ≈ 86,6 kN', '100 · sin 30° = 50 kN', '100 kN'],
    answer: 1,
    why: 'Komponen tegak = F · sin θ = 100 · 0,5 = 50 kN. Komponen mendatarnya F · cos θ ≈ 86,6 kN.',
  },
  {
    q: 'Dua gaya sama besar, 40 kN, saling berlawanan arah pada satu garis. Resultannya...',
    options: ['80 kN', '0 kN', '40 kN'],
    answer: 1,
    why: 'Komponen keduanya saling meniadakan, jadi resultan nol. Benda tetap diam, tetapi bahannya tetap menerima tegangan.',
  },
  {
    q: 'Gaya 10 kN dipindahkan dari jarak 1 m ke jarak 3 m dari titik putar. Momennya...',
    options: ['Tetap', 'Menjadi 3 kali', 'Menjadi sepertiganya'],
    answer: 1,
    why: 'M = F · d. Jarak tiga kali lipat membuat momen tiga kali lipat. Karena itu beban jauh dari tumpuan atau las lebih berbahaya.',
  },
  {
    q: 'Beban 30 kN berjarak 2 m dari tumpu kiri jungkat-jungkit. Agar seimbang, beban 20 kN di kanan harus berjarak...',
    options: ['1,33 m', '3 m', '4,5 m'],
    answer: 1,
    why: 'M kiri = 30 · 2 = 60 kN·m. d₂ = 60 / 20 = 3 m.',
  },
]);
