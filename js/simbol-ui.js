import { TYPES, SIDES, CONTOURS, defaultSpec, labelsFor, describe, validate, convertSpec, legFromThroat, makeQuiz } from './simbol.js';
import { $, mountQuiz } from './ui.js';

const NS = 'http://www.w3.org/2000/svg';
const el = (name, attrs = {}, text) => {
  const e = document.createElementNS(NS, name);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  if (text !== undefined) e.textContent = text;
  return e;
};

/* ---------- Penggambar simbol ---------- */
const REF_Y = 105;
const X_START = 110;
const X_END = 400;
const X0 = 235;
const ID_Y = 117; // garis putus-putus ISO

function symbolHeight(type) { return type === 'fillet' ? 16 : 14; }

function drawBasic(g, type, y, dir, col, fill) {
  const st = { stroke: col, 'stroke-width': 2.2, fill: 'none', 'stroke-linejoin': 'round', 'stroke-linecap': 'round' };
  if (type === 'fillet') {
    g.appendChild(el('path', { d: `M${X0},${y} L${X0},${y + dir * 16} L${X0 + 16},${y} Z`, ...st, fill }));
  } else if (type === 'square') {
    g.appendChild(el('line', { x1: X0 - 3, x2: X0 - 3, y1: y, y2: y + dir * 14, ...st }));
    g.appendChild(el('line', { x1: X0 + 3, x2: X0 + 3, y1: y, y2: y + dir * 14, ...st }));
  } else if (type === 'V') {
    g.appendChild(el('polyline', { points: `${X0 - 9},${y} ${X0},${y + dir * 14} ${X0 + 9},${y}`, ...st }));
  } else if (type === 'U') {
    const sweep = dir > 0 ? 0 : 1;
    g.appendChild(el('path', { d: `M${X0 - 9},${y} V${y + dir * 8} A9 6 0 0 ${sweep} ${X0 + 9},${y + dir * 8} V${y}`, ...st }));
  }
}

function drawContour(g, kind, type, y, dir, col) {
  if (!kind || kind === 'none') return;
  const yc = y + dir * (symbolHeight(type) + 6);
  const st = { stroke: col, 'stroke-width': 2, fill: 'none', 'stroke-linecap': 'round' };
  if (kind === 'flush') g.appendChild(el('line', { x1: X0 - 9, x2: X0 + 9, y1: yc, y2: yc, ...st }));
  else if (kind === 'convex') g.appendChild(el('path', { d: `M${X0 - 9},${yc} Q${X0},${yc + dir * 9} ${X0 + 9},${yc}`, ...st }));
  else g.appendChild(el('path', { d: `M${X0 - 9},${yc} Q${X0},${yc - dir * 9} ${X0 + 9},${yc}`, ...st }));
}

/** Gambar simbol lengkap. hl = nama bagian yang disorot (opsional). */
export function drawWeldSymbol(svg, s, hl) {
  svg.innerHTML = '';
  const g = el('g');
  svg.appendChild(g);
  const C = (part) => (hl === part ? 'var(--accent)' : 'var(--text)');
  const W = (part) => (hl === part ? 3.6 : 2);
  const part = (name) => { const e = el('g', { 'data-part': name }); g.appendChild(e); return e; };

  // garis panah
  const pa = part('arrow');
  pa.appendChild(el('line', { x1: X_START, y1: REF_Y, x2: 62, y2: 160, stroke: C('arrow'), 'stroke-width': W('arrow') }));
  pa.appendChild(el('polygon', { points: '56,166 72,158 62,148', fill: C('arrow') }));
  // sambungan yang ditunjuk (sketsa kecil)
  g.appendChild(el('line', { x1: 20, y1: 166, x2: 90, y2: 166, stroke: 'var(--muted)', 'stroke-width': 1.5 }));
  g.appendChild(el('text', { x: 22, y: 184, class: 'muted' }, 'sambungan'));

  // garis referensi
  const pr = part('ref');
  pr.appendChild(el('line', { x1: X_START, y1: REF_Y, x2: X_END, y2: REF_Y, stroke: C('ref'), 'stroke-width': W('ref') }));
  // garis putus-putus (ISO sistem A)
  if (s.std === 'ISO') {
    const pi = part('ident');
    pi.appendChild(el('line', { x1: X_START, y1: ID_Y, x2: X_END, y2: ID_Y, stroke: C('ident'), 'stroke-width': W('ident'), 'stroke-dasharray': '7 5' }));
  }
  // ekor
  const pt = part('tail');
  if (s.process || hl === 'tail') {
    pt.appendChild(el('polyline', { points: `${X_END + 22},${REF_Y - 20} ${X_END},${REF_Y} ${X_END + 22},${REF_Y + 20}`, fill: 'none', stroke: C('tail'), 'stroke-width': W('tail') }));
    pt.appendChild(el('text', { x: X_END + 28, y: REF_Y + 4, fill: C('tail'), 'font-weight': 700 }, s.process || '…'));
  }

  // simbol sisi
  const placements = [];
  const arrowOn = s.side === 'arrow' || s.side === 'both';
  const otherOn = s.side === 'other' || s.side === 'both';
  if (s.std === 'ISO') {
    if (arrowOn) placements.push({ y: REF_Y, dir: -1 });
    if (otherOn) placements.push({ y: ID_Y, dir: 1 });
  } else {
    if (arrowOn) placements.push({ y: REF_Y, dir: 1 });
    if (otherOn) placements.push({ y: REF_Y, dir: -1 });
  }
  const { left, right } = labelsFor(s);
  const psym = part('symbol');
  const pl = part('left');
  const prt = part('right');
  for (const p of placements) {
    drawBasic(psym, s.type, p.y, p.dir, C('symbol'), hl === 'symbol' ? 'var(--accent)' : s.type === 'fillet' ? 'var(--accent-soft)' : 'none');
    drawContour(psym, s.contour, s.type, p.y, p.dir, C('symbol'));
    const ty = p.y + p.dir * 11 + 4;
    if (left) pl.appendChild(el('text', { x: X0 - 14, y: ty, 'text-anchor': 'end', fill: C('left'), 'font-weight': 700, 'font-size': 17 }, left));
    if (right) prt.appendChild(el('text', { x: X0 + 24, y: ty, fill: C('right'), 'font-weight': 700, 'font-size': 17 }, right));
  }

  // tambahan: lingkaran dan bendera di pertemuan garis panah dan garis referensi
  const ps = part('supp');
  if (s.allAround) ps.appendChild(el('circle', { cx: X_START, cy: REF_Y, r: 8, fill: 'none', stroke: C('supp'), 'stroke-width': W('supp') }));
  if (s.field) {
    ps.appendChild(el('line', { x1: X_START, y1: REF_Y, x2: X_START, y2: REF_Y - 28, stroke: C('supp'), 'stroke-width': W('supp') }));
    ps.appendChild(el('polygon', { points: `${X_START},${REF_Y - 28} ${X_START},${REF_Y - 14} ${X_START + 16},${REF_Y - 21}`, fill: C('supp') }));
  }
  g.appendChild(el('text', { x: 232, y: 24, 'text-anchor': 'middle', class: 'muted' }, s.std === 'ISO' ? 'ISO 2553 sistem A' : 'AWS A2.4'));
}

/* ---------- Penampang sambungan ---------- */
function drawJoint(svg, s) {
  svg.innerHTML = '';
  const g = el('g');
  svg.appendChild(g);
  const plate = { fill: 'var(--muted)', opacity: 0.35, stroke: 'var(--muted)' };
  const weld = { fill: 'var(--accent)', opacity: 0.85, stroke: 'var(--accent)' };
  const arrowOn = s.side === 'arrow' || s.side === 'both';
  const otherOn = s.side === 'other' || s.side === 'both';
  const arrowHead = (x1, y1, x2, y2) => {
    g.appendChild(el('line', { x1, y1, x2, y2, stroke: 'var(--text)', 'stroke-width': 2 }));
    const a = Math.atan2(y2 - y1, x2 - x1);
    const p = (ang, r) => `${x2 - r * Math.cos(a + ang)},${y2 - r * Math.sin(a + ang)}`;
    g.appendChild(el('polygon', { points: `${x2},${y2} ${p(0.4, 11)} ${p(-0.4, 11)}`, fill: 'var(--text)' }));
  };
  if (s.type === 'fillet') {
    const leg = s.size > 0 ? (s.std === 'ISO' && s.sizeKind === 'a' ? legFromThroat(s.size) : s.size) : 6;
    const sz = Math.max(10, Math.min(38, leg * 3));
    g.appendChild(el('rect', { x: 30, y: 120, width: 200, height: 22, ...plate }));
    g.appendChild(el('rect', { x: 120, y: 30, width: 20, height: 90, ...plate }));
    if (arrowOn) g.appendChild(el('polygon', { points: `140,120 140,${120 - sz} ${140 + sz},120`, ...weld }));
    if (otherOn) g.appendChild(el('polygon', { points: `120,120 120,${120 - sz} ${120 - sz},120`, ...weld }));
    arrowHead(222, 40, 147, 112);
    g.appendChild(el('text', { x: 178, y: 164, 'text-anchor': 'middle', class: 'muted' }, 'sisi panah'));
    g.appendChild(el('text', { x: 82, y: 164, 'text-anchor': 'middle', class: 'muted' }, 'sisi lain'));
    return;
  }
  // sambungan tumpul: pelat 40 tebal, celah 6
  const yT = 70; const yB = 110; const gx1 = 127; const gx2 = 133;
  g.appendChild(el('rect', { x: 20, y: yT, width: gx1 - 20, height: yB - yT, ...plate }));
  g.appendChild(el('rect', { x: gx2, y: yT, width: 240 - gx2, height: yB - yT, ...plate }));
  g.appendChild(el('rect', { x: gx1, y: yT, width: gx2 - gx1, height: yB - yT, ...weld }));
  const both = arrowOn && otherOn;
  const d = both ? 16 : 32;
  const w = d * 0.58;
  const groove = (flip) => {
    const tr = flip ? `translate(0,${yT + yB}) scale(1,-1)` : '';
    const grp = el('g', tr ? { transform: tr } : {});
    if (s.type === 'V') {
      grp.appendChild(el('polygon', { points: `${gx1 - w},${yT} ${gx2 + w},${yT} ${gx2},${yT + d} ${gx1},${yT + d}`, ...weld }));
    } else if (s.type === 'U') {
      const r = Math.min(20, d);
      grp.appendChild(el('path', { d: `M${gx1 - r},${yT} H${gx2 + r} Q${gx2 + r},${yT + d} ${gx2},${yT + d} H${gx1} Q${gx1 - r},${yT + d} ${gx1 - r},${yT} Z`, ...weld }));
    }
    g.appendChild(grp);
  };
  if (s.type !== 'square') { if (arrowOn) groove(false); if (otherOn) groove(true); }
  arrowHead(205, 22, 142, 64);
  g.appendChild(el('text', { x: 20, y: 40, 'text-anchor': 'start', class: 'muted' }, 'sisi panah (atas)'));
  g.appendChild(el('text', { x: 230, y: 138, 'text-anchor': 'end', class: 'muted' }, 'sisi lain (bawah)'));
  g.appendChild(el('text', { x: 130, y: 176, 'text-anchor': 'middle', class: 'muted' }, 'penampang melintang las'));
}

/* ---------- Anatomi ---------- */
const PARTS = {
  arrow: ['Garis panah', 'Ujung panah menyentuh sambungan yang dimaksud. Sisi tempat panah berada disebut <b>sisi panah</b> (arrow side). Sisi sebaliknya adalah <b>sisi lain</b> (other side).'],
  ref: ['Garis referensi', 'Garis datar tempat simbol dan ukuran ditulis. Dibaca dari kiri ke kanan. Pada ISO sistem A, simbol sisi panah diletakkan pada garis ini. Pada AWS, simbol di bawah garis berarti sisi panah dan di atas garis berarti sisi lain.'],
  ident: ['Garis putus-putus (hanya ISO sistem A)', 'Sejajar dengan garis utuh, boleh digambar di atas atau di bawahnya. Simbol sisi lain diletakkan pada garis ini. Pada las yang simetris, garis ini boleh tidak digambar.'],
  symbol: ['Simbol dasar', 'Bentuknya meniru penampang las: segitiga untuk las sudut, dua garis sejajar untuk alur I, V untuk alur V, dan U untuk alur U. Tanda di sisi luar simbol (garis lurus, busur cembung atau cekung) menyatakan kontur permukaan las.'],
  left: ['Ukuran di kiri simbol', 'Ukuran penampang las. ISO: huruf a atau z diikuti angka (a = tebal throat, z = panjang kaki), sedangkan alur memakai s (penetrasi). AWS: angka leg tanpa huruf. Ingat a = z/√2.'],
  right: ['Data di kanan simbol', 'Panjang las. ISO: n × l (e), yaitu jumlah segmen, panjang tiap segmen, dan celah antar segmen. AWS: panjang-pitch, dengan pitch dari pusat ke pusat. Bila kosong, las menerus.'],
  supp: ['Tanda tambahan', 'Lingkaran pada pertemuan garis panah dan garis referensi berarti las keliling (all around). Bendera berarti las dikerjakan di lapangan atau lokasi pemasangan.'],
  tail: ['Ekor', 'Berisi keterangan tambahan, misalnya proses las. ISO memakai kode proses ISO 4063 (111 las busur manual, 135 MAG, 141 TIG). AWS memakai singkatan seperti SMAW, GMAW, GTAW, atau rujukan spesifikasi.'],
};
let anStd = 'ISO';
let anPart = null;
function renderAnat() {
  const s = { ...defaultSpec(), std: anStd, type: 'fillet', side: anStd === 'ISO' ? 'both' : 'arrow', sizeKind: 'z', size: 6,
    length: 80, n: anStd === 'ISO' ? 3 : 1, spacing: anStd === 'ISO' ? 90 : 170, contour: 'convex', allAround: false, field: true, process: anStd === 'ISO' ? '135' : 'GMAW' };
  drawWeldSymbol($('svgAnat'), s, anPart);
  const keys = Object.keys(PARTS).filter((k) => anStd === 'ISO' || k !== 'ident');
  $('partBtns').innerHTML = keys.map((k) => `<button type="button" class="btn-opt" data-k="${k}" style="padding:6px 10px">${PARTS[k][0]}</button>`).join('');
  $('partBtns').querySelectorAll('button').forEach((b) => {
    if (b.dataset.k === anPart) b.classList.add('right');
    b.addEventListener('click', () => { anPart = b.dataset.k; renderAnat(); });
  });
  $('partInfo').innerHTML = anPart && PARTS[anPart] ? `<b>${PARTS[anPart][0]}.</b> ${PARTS[anPart][1]}` : 'Pilih salah satu bagian di atas untuk melihat artinya. Bagian yang dipilih akan disorot pada gambar.';
}
$('anStd').addEventListener('change', () => { anStd = $('anStd').value; if (anStd === 'AWS' && anPart === 'ident') anPart = null; renderAnat(); });

/* ---------- Pembangun ---------- */
const B = {
  std: $('bStd'), type: $('bType'), side: $('bSide'), kind: $('bKind'), size: $('bSize'), len: $('bLen'), n: $('bN'), sp: $('bSp'),
  contour: $('bContour'), proc: $('bProc'), all: $('bAll'), field: $('bField'),
};
B.type.innerHTML = Object.entries(TYPES).map(([k, t]) => `<option value="${k}">${t.name}</option>`).join('');
B.side.innerHTML = Object.entries(SIDES).map(([k, v]) => `<option value="${k}">${v}</option>`).join('');
B.contour.innerHTML = Object.entries(CONTOURS).map(([k, v]) => `<option value="${k}">${v}</option>`).join('');
const PROCS = { ISO: [['', 'Tanpa'], ['111', '111 las busur manual'], ['135', '135 MAG'], ['141', '141 TIG']], AWS: [['', 'Tanpa'], ['SMAW', 'SMAW'], ['GMAW', 'GMAW'], ['GTAW', 'GTAW']] };
let lastStd = null;

function readBuilder() {
  const std = B.std.value;
  const type = B.type.value;
  return {
    std, type, side: B.side.value,
    sizeKind: type === 'fillet' ? (std === 'ISO' ? B.kind.value : 'z') : 's',
    size: +B.size.value, length: +B.len.value, n: std === 'ISO' ? +B.n.value : 1, spacing: +B.sp.value,
    allAround: B.all.checked, field: B.field.checked, contour: B.contour.value, process: B.proc.value,
  };
}

function renderBuilder() {
  const std = B.std.value;
  if (std !== lastStd) {
    B.proc.innerHTML = PROCS[std].map(([v, t]) => `<option value="${v}">${t}</option>`).join('');
    lastStd = std;
  }
  $('kindBox').style.display = std === 'ISO' && B.type.value === 'fillet' ? '' : 'none';
  $('nBox').style.display = std === 'ISO' ? '' : 'none';
  $('bSizeLbl').innerHTML = B.type.value === 'fillet' ? `Ukuran ${std === 'ISO' ? '(a atau z)' : '(leg)'} <output>${B.size.value} mm</output>` : `Kedalaman las s <output>${B.size.value} mm</output>`;
  $('bSpLbl').innerHTML = `${std === 'ISO' ? 'Celah antar segmen (e)' : 'Pitch (pusat ke pusat)'} <output>${B.sp.value} mm</output>`;
  $('bLenO').textContent = `${B.len.value} mm`;
  $('bNO').textContent = B.n.value;
  const s = readBuilder();
  const errs = validate(s);
  $('bErr').innerHTML = errs.map((e) => `<div class="alert">${e}</div>`).join('');
  drawWeldSymbol($('svgBuild'), s);
  drawJoint($('svgJoint'), s);
  $('bRead').innerHTML = describe(s).map((t) => `<li>${t}</li>`).join('');
  const c = convertSpec(s);
  const lc = labelsFor(c);
  $('convTxt').textContent = `${c.std}: ${lc.left || '–'} ${lc.right ? '· ' + lc.right : ''}`;
  $('convNote').textContent = s.std === 'ISO'
    ? 'AWS memakai leg dan pitch pusat ke pusat. Jumlah segmen n tidak ditulis pada simbol AWS.'
    : 'ISO memakai z atau a dan celah antar segmen. Jumlah segmen n ditentukan dari panjang sambungan.';
}
Object.values(B).forEach((e) => { e.addEventListener('input', renderBuilder); e.addEventListener('change', renderBuilder); });

/* ---------- Soal ---------- */
function newQuiz() {
  const q = makeQuiz(Math.random);
  drawWeldSymbol($('svgQuiz'), q.spec);
  mountQuiz($('quiz'), q.questions);
}
$('newQuiz').addEventListener('click', newQuiz);

renderAnat();
renderBuilder();
newQuiz();
