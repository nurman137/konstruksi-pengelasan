import { beamAnalysis } from './calc.js';
import { $, fmt, mountQuiz } from './ui.js';

const NS = 'http://www.w3.org/2000/svg';
const W = 640;
const X0 = 50;
const X1 = 600;

const inp = { L: $('L'), P: $('P'), a: $('a'), w: $('w') };
const out = { L: $('Lo'), P: $('Po'), a: $('ao'), w: $('wo') };
const svg = $('plot');

function el(name, attrs = {}, text) {
  const e = document.createElementNS(NS, name);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  if (text !== undefined) e.textContent = text;
  return e;
}

function read() {
  const L = parseFloat(inp.L.value);
  let a = parseFloat(inp.a.value);
  // posisi beban dijaga di dalam bentang
  a = Math.min(Math.max(a, 0.1 * L), 0.9 * L);
  return { L, P: parseFloat(inp.P.value), a, w: parseFloat(inp.w.value) };
}

function syncControls(s) {
  inp.a.max = String(s.L - 0.5);
  inp.a.value = String(Math.round(s.a * 2) / 2);
  out.L.textContent = `${fmt(s.L, 1)} m`;
  out.P.textContent = `${fmt(s.P, 0)} kN`;
  out.a.textContent = `${fmt(s.a, 1)} m`;
  out.w.textContent = `${fmt(s.w, 0)} kN/m`;
}

function drawBeam(g, s, xs) {
  const y = 90;
  // balok
  g.appendChild(el('rect', { x: X0, y: y - 8, width: X1 - X0, height: 16, fill: 'var(--muted)', opacity: 0.35, stroke: 'var(--muted)' }));
  // tumpuan kiri (sendi) dan kanan (rol)
  g.appendChild(el('polygon', { points: `${X0},${y + 8} ${X0 - 12},${y + 30} ${X0 + 12},${y + 30}`, fill: 'none', stroke: 'var(--text)', 'stroke-width': 2 }));
  g.appendChild(el('circle', { cx: X1, cy: y + 20, r: 10, fill: 'none', stroke: 'var(--text)', 'stroke-width': 2 }));
  g.appendChild(el('line', { x1: X1 - 16, x2: X1 + 16, y1: y + 32, y2: y + 32, stroke: 'var(--text)', 'stroke-width': 2 }));
  // beban merata
  if (s.w > 0) {
    const n = 14;
    for (let i = 0; i <= n; i++) {
      const x = X0 + ((X1 - X0) * i) / n;
      g.appendChild(el('line', { x1: x, x2: x, y1: y - 30, y2: y - 10, stroke: 'var(--blue)', 'stroke-width': 1.5 }));
    }
    g.appendChild(el('line', { x1: X0, x2: X1, y1: y - 30, y2: y - 30, stroke: 'var(--blue)', 'stroke-width': 1.5 }));
    g.appendChild(el('text', { x: X0 + 4, y: y - 36, fill: 'var(--blue)' }, `w = ${fmt(s.w, 0)} kN/m`));
  }
  // beban titik (bisa diseret)
  if (s.P > 0) {
    const px = xs(s.a);
    const h = 28 + (s.P / 100) * 28;
    const grp = el('g', { id: 'load', style: 'cursor: ew-resize' });
    grp.appendChild(el('rect', { x: px - 18, y: y - 8 - h - 8, width: 36, height: h + 24, fill: 'transparent' }));
    grp.appendChild(el('line', { x1: px, x2: px, y1: y - 8 - h, y2: y - 10, stroke: 'var(--accent)', 'stroke-width': 3 }));
    grp.appendChild(el('polygon', { points: `${px},${y - 8} ${px - 7},${y - 20} ${px + 7},${y - 20}`, fill: 'var(--accent)' }));
    grp.appendChild(el('text', { x: px + 10, y: y - 8 - h + 8, fill: 'var(--accent)', 'font-weight': 700 }, `P = ${fmt(s.P, 0)} kN`));
    g.appendChild(grp);
  }
  // dimensi
  g.appendChild(el('text', { x: (X0 + X1) / 2 - 18, y: y + 56, class: 'muted' }, `L = ${fmt(s.L, 1)} m`));
  g.appendChild(el('text', { x: X0 - 10, y: y + 48, class: 'muted' }, 'A'));
  g.appendChild(el('text', { x: X1 + 4, y: y + 48, class: 'muted' }, 'B'));
}

function drawDiagram(g, { top, height, title, unit, values, xs, yMin, yMax, color }) {
  const yOf = (v) => top + ((yMax - v) / (yMax - yMin || 1)) * height;
  const y0 = yOf(0);
  g.appendChild(el('text', { x: X0, y: top - 8, 'font-weight': 700 }, `${title} (${unit})`));
  g.appendChild(el('line', { x1: X0, x2: X1, y1: y0, y2: y0, class: 'axis' }));
  const d = values.map((p, i) => `${i ? 'L' : 'M'}${xs(p.x).toFixed(1)},${yOf(p.v).toFixed(1)}`).join(' ');
  const area = `M${xs(values[0].x)},${y0} ` + values.map((p) => `L${xs(p.x).toFixed(1)},${yOf(p.v).toFixed(1)}`).join(' ') + ` L${xs(values[values.length - 1].x)},${y0} Z`;
  g.appendChild(el('path', { d: area, fill: color, opacity: 0.18 }));
  g.appendChild(el('path', { d, fill: 'none', stroke: color, 'stroke-width': 2 }));
  return yOf;
}

function render() {
  const s = read();
  syncControls(s);
  const r = beamAnalysis(s);
  const xs = (x) => X0 + (x / s.L) * (X1 - X0);

  svg.innerHTML = '';
  const g = el('g');
  svg.appendChild(g);
  drawBeam(g, s, xs);

  // Diagram gaya geser
  const vAbs = Math.max(r.Vmax, 1);
  const vTop = 190;
  const vH = 130;
  const yV = drawDiagram(g, {
    top: vTop, height: vH, title: 'Diagram gaya geser V', unit: 'kN',
    values: r.pts.map((p) => ({ x: p.x, v: p.V })), xs, yMin: -vAbs, yMax: vAbs, color: 'var(--blue)',
  });
  g.appendChild(el('text', { x: X0 + 4, y: yV(r.RA) + 14, class: 'muted' }, `${fmt(r.RA, 1)}`));
  g.appendChild(el('text', { x: X1 - 40, y: yV(-r.RB) + 14, class: 'muted' }, `-${fmt(r.RB, 1)}`));

  // Diagram momen
  const mAbs = Math.max(r.Mmax, 1);
  const mTop = 380;
  const mH = 130;
  // momen positif ke bawah: sumbu dibalik
  const yM = drawDiagram(g, {
    top: mTop, height: mH, title: 'Diagram momen lentur M', unit: 'kNm',
    values: r.pts.map((p) => ({ x: p.x, v: -p.M })), xs, yMin: -mAbs, yMax: 0, color: 'var(--accent)',
  });
  g.appendChild(el('circle', { cx: xs(r.xMmax), cy: yM(-r.Mmax), r: 4, fill: 'var(--accent)' }));
  g.appendChild(el('text', { x: Math.min(xs(r.xMmax) + 8, X1 - 100), y: yM(-r.Mmax) + 14, fill: 'var(--accent)', 'font-weight': 700 }, `Mmaks = ${fmt(r.Mmax, 1)} kNm`));

  // Hasil
  $('results').innerHTML = [
    ['Reaksi di A', fmt(r.RA, 2), 'kN'],
    ['Reaksi di B', fmt(r.RB, 2), 'kN'],
    ['Geser maksimum', fmt(r.Vmax, 2), 'kN'],
    ['Momen maksimum', fmt(r.Mmax, 2), `kNm, di x = ${fmt(r.xMmax, 2)} m`],
  ].map(([k, v, u]) => `<div class="stat"><div class="k">${k}</div><div class="v">${v}</div><div class="u">${u}</div></div>`).join('');

  // Langkah
  const b = s.L - s.a;
  const steps = [];
  steps.push(`<b>Reaksi tumpuan.</b> Ambil momen terhadap titik A, lalu terhadap B.
    <span class="eq">RB = (P·a + w·L²/2) / L\n   = (${fmt(s.P, 0)}·${fmt(s.a, 1)} + ${fmt(s.w, 0)}·${fmt(s.L, 1)}²/2) / ${fmt(s.L, 1)} = ${fmt(r.RB, 2)} kN</span>
    <span class="eq">RA = P + w·L − RB\n   = ${fmt(s.P, 0)} + ${fmt(s.w, 0)}·${fmt(s.L, 1)} − ${fmt(r.RB, 2)} = ${fmt(r.RA, 2)} kN</span>`);
  steps.push(`<b>Cek kesetimbangan.</b> Jumlah gaya vertikal harus nol: RA + RB = P + w·L.
    <span class="eq">${fmt(r.RA, 2)} + ${fmt(r.RB, 2)} = ${fmt(r.RA + r.RB, 2)} kN\nP + w·L = ${fmt(s.P + s.w * s.L, 2)} kN</span>`);
  steps.push(`<b>Gaya geser V.</b> Mulai dari RA di kiri. Setiap beban ke bawah mengurangi V. Beban titik membuat V <i>melompat turun</i> sebesar P di x = a.
    <span class="eq">V sebelum beban = RA − w·x\nV sesudah beban = RA − w·x − P</span>`);
  steps.push(`<b>Momen lentur M.</b> Momen di suatu titik adalah jumlah momen gaya di sebelah kirinya.
    <span class="eq">M(x) = RA·x − w·x²/2 − P·(x − a)   (suku P hanya untuk x &gt; a)</span>
    Momen terbesar ada di titik tempat V melewati nol: <b>${fmt(r.Mmax, 2)} kNm</b> di x = ${fmt(r.xMmax, 2)} m.`);
  if (s.w === 0) {
    steps.push(`<b>Bentuk sederhana (tanpa beban merata).</b> Momen maksimum berada tepat di bawah beban.
      <span class="eq">Mmaks = P·a·b / L = ${fmt(s.P, 0)}·${fmt(s.a, 1)}·${fmt(b, 1)} / ${fmt(s.L, 1)} = ${fmt(s.P * s.a * b / s.L, 2)} kNm</span>`);
  }
  $('steps').innerHTML = steps.map((t) => `<li>${t}</li>`).join('');

  // pegangan seret beban
  const load = document.getElementById('load');
  if (load) {
    load.addEventListener('pointerdown', (ev) => {
      ev.preventDefault();
      load.setPointerCapture?.(ev.pointerId);
      const move = (e) => {
        const pt = svg.createSVGPoint();
        pt.x = e.clientX; pt.y = e.clientY;
        const p = pt.matrixTransform(svg.getScreenCTM().inverse());
        const a = ((p.x - X0) / (X1 - X0)) * s.L;
        inp.a.value = String(Math.round(Math.min(Math.max(a, 0.1 * s.L), 0.9 * s.L) * 2) / 2);
        render();
      };
      const up = () => { window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); };
      window.addEventListener('pointermove', move);
      window.addEventListener('pointerup', up);
    });
  }
}

Object.values(inp).forEach((i) => i.addEventListener('input', render));
render();

mountQuiz($('quiz'), [
  {
    q: 'Dengan hanya satu beban titik P, di mana momen lentur terbesar terjadi?',
    options: ['Di tumpuan A', 'Tepat di bawah beban', 'Selalu di tengah bentang'],
    answer: 1,
    why: 'Momen terbesar ada di titik tempat gaya geser berganti tanda, yaitu tepat di bawah beban titik. Ia di tengah bentang hanya jika bebannya di tengah.',
  },
  {
    q: 'Beban digeser dari tengah bentang ke dekat tumpuan A. Apa yang terjadi pada momen maksimum?',
    options: ['Membesar', 'Mengecil', 'Tetap sama'],
    answer: 1,
    why: 'Mmaks = P·a·b / L. Hasil kali a·b paling besar saat beban di tengah, jadi menggeser beban ke tepi memperkecil momen. Coba dengan slider.',
  },
  {
    q: 'Jumlah reaksi RA + RB harus sama dengan...',
    options: ['Selisih beban dan panjang bentang', 'Total beban ke bawah (P + w·L)', 'Momen maksimum'],
    answer: 1,
    why: 'Ini syarat kesetimbangan gaya vertikal. Jika tidak sama, balok akan bergerak, bukan diam.',
  },
]);
