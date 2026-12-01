import { KINDS, grooveSection, massPerMeter, validateGroove, fullStrengthThroat, doubleFilletArea, xSavingPercent } from './sambungan.js';
import { $, fmt, mountQuiz } from './ui.js';

const NS = 'http://www.w3.org/2000/svg';
const el = (name, attrs = {}, text) => {
  const e = document.createElementNS(NS, name);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  if (text !== undefined) e.textContent = text;
  return e;
};
const PLATE = { fill: 'var(--muted)', opacity: 0.35, stroke: 'var(--muted)' };
const WELD = { fill: 'var(--accent)', opacity: 0.85, stroke: 'var(--accent)' };

/* ---------- 1. Enam tipe sambungan ---------- */
const TYPES = {
  butt: {
    name: 'Tumpul (butt)', draw(g) {
      g.appendChild(el('rect', { x: 20, y: 80, width: 108, height: 32, ...PLATE }));
      g.appendChild(el('rect', { x: 132, y: 80, width: 108, height: 32, ...PLATE }));
      g.appendChild(el('polygon', { points: '108,80 152,80 132,104 128,104', ...WELD }));
      g.appendChild(el('rect', { x: 128, y: 80, width: 4, height: 32, ...WELD }));
    },
    uraian: 'Dua pelat sebidang, bertemu pada tepinya.',
    las: 'Las alur (I, V, X, U); penetrasi penuh atau sebagian.',
    cocok: 'Menyambung pelat sepanjang jalur beban. Paling baik untuk fatigue bila penetrasi penuh dan permukaan dihaluskan.',
    awas: 'Perlu persiapan tepi dan penyelarasan yang teliti.',
  },
  tee: {
    name: 'T', draw(g) {
      g.appendChild(el('rect', { x: 30, y: 128, width: 200, height: 24, ...PLATE }));
      g.appendChild(el('rect', { x: 118, y: 40, width: 24, height: 88, ...PLATE }));
      g.appendChild(el('polygon', { points: '142,128 142,108 162,128', ...WELD }));
      g.appendChild(el('polygon', { points: '118,128 118,108 98,128', ...WELD }));
    },
    uraian: 'Satu pelat tegak lurus di tengah pelat lain.',
    las: 'Las sudut (satu atau dua sisi), atau las alur bevel (penetrasi penuh).',
    cocok: 'Pengaku, gelagar, dan dudukan. Sangat umum karena tidak perlu bevel bila memakai las sudut.',
    awas: 'Jika pelat tegak ditarik, gaya melewati tebal pelat dasar: risiko lamellar tearing dan retak di akar.',
  },
  cross: {
    name: 'Silang (cruciform)', draw(g) {
      g.appendChild(el('rect', { x: 30, y: 92, width: 200, height: 24, ...PLATE }));
      g.appendChild(el('rect', { x: 118, y: 24, width: 24, height: 68, ...PLATE }));
      g.appendChild(el('rect', { x: 118, y: 116, width: 24, height: 68, ...PLATE }));
      g.appendChild(el('polygon', { points: '142,92 142,76 158,92', ...WELD }));
      g.appendChild(el('polygon', { points: '118,92 118,76 102,92', ...WELD }));
      g.appendChild(el('polygon', { points: '142,116 142,132 158,116', ...WELD }));
      g.appendChild(el('polygon', { points: '118,116 118,132 102,116', ...WELD }));
    },
    uraian: 'Dua pelat tegak, di atas dan di bawah satu pelat tengah, segaris.',
    las: 'Empat las sudut, atau las alur penetrasi penuh.',
    cocok: 'Gaya diteruskan lurus melewati pelat tengah (misalnya pada pelat penggantung).',
    awas: 'Beban lewat tebal pelat tengah; kelas fatigue rendah dengan las sudut karena retak dapat mulai dari akar las.',
  },
  corner: {
    name: 'Sudut (corner)', draw(g) {
      g.appendChild(el('rect', { x: 70, y: 36, width: 24, height: 120, ...PLATE }));
      g.appendChild(el('rect', { x: 94, y: 132, width: 120, height: 24, ...PLATE }));
      g.appendChild(el('polygon', { points: '94,132 94,112 114,132', ...WELD }));
    },
    uraian: 'Dua pelat membentuk sudut, bertemu di tepinya.',
    las: 'Las sudut, atau las alur bevel.',
    cocok: 'Kotak, tangki, dan rangka tabung persegi.',
    awas: 'Sudut yang dilas hanya dari satu sisi menahan momen dengan buruk; pertimbangkan las di kedua sisi.',
  },
  lap: {
    name: 'Tumpang (lap)', draw(g) {
      g.appendChild(el('rect', { x: 30, y: 74, width: 130, height: 22, ...PLATE }));
      g.appendChild(el('rect', { x: 100, y: 96, width: 130, height: 22, ...PLATE }));
      g.appendChild(el('polygon', { points: '160,96 160,80 176,96', ...WELD }));
      g.appendChild(el('polygon', { points: '100,96 84,96 100,112', ...WELD }));
    },
    uraian: 'Dua pelat bertumpuk sebagian.',
    las: 'Las sudut pada ujung pelat (dan bisa pada slot atau lubang).',
    cocok: 'Pekerjaan sederhana tanpa persiapan tepi dan toleransi pas yang longgar.',
    awas: 'Gaya berbelok melewati sambungan sehingga ada lentur tambahan (eksentrisitas). Fatigue buruk, dan celah antara pelat bisa menjadi tempat korosi.',
  },
  edge: {
    name: 'Tepi (edge)', draw(g) {
      g.appendChild(el('rect', { x: 50, y: 70, width: 150, height: 18, ...PLATE }));
      g.appendChild(el('rect', { x: 50, y: 88, width: 150, height: 18, ...PLATE }));
      g.appendChild(el('polygon', { points: '200,70 212,74 214,88 212,102 200,106', ...WELD }));
    },
    uraian: 'Dua pelat sejajar dengan tepi sebidang, dilas di tepinya.',
    las: 'Las tepi.',
    cocok: 'Pelat tipis, penyekat, dan pekerjaan non-struktural.',
    awas: 'Tidak dipakai untuk beban utama.',
  },
};
let curType = 'butt';
function renderType() {
  const t = TYPES[curType];
  const svg = $('svgType');
  svg.innerHTML = '';
  const g = el('g');
  svg.appendChild(g);
  t.draw(g);
  g.appendChild(el('text', { x: 130, y: 180, 'text-anchor': 'middle', 'font-weight': 700 }, `Sambungan ${t.name}`));
  $('typeInfo').innerHTML = `<p><b>${t.uraian}</b></p>
    <p><b>Las yang dipakai.</b> ${t.las}</p><p><b>Cocok untuk.</b> ${t.cocok}</p><p><b>Perhatikan.</b> ${t.awas}</p>`;
  $('typeBtns').querySelectorAll('button').forEach((b) => b.classList.toggle('right', b.dataset.k === curType));
}
$('typeBtns').innerHTML = Object.entries(TYPES).map(([k, t]) => `<button type="button" class="btn-opt" data-k="${k}" style="padding:6px 10px">${t.name}</button>`).join('');
$('typeBtns').querySelectorAll('button').forEach((b) => b.addEventListener('click', () => { curType = b.dataset.k; renderType(); }));

/* ---------- Penggambar alur ---------- */
/** Gambar penampang sambungan tumpul. hl: bagian yang disorot (anatomi). */
function drawGroove(svg, kind, p, opt = {}) {
  svg.innerHTML = '';
  const g = el('g');
  svg.appendChild(g);
  const s = grooveSection(kind, p);
  const margin = Math.max(22, p.t);
  const worldW = 2 * s.halfWidthTop + 2 * margin;
  const sc = Math.min(380 / worldW, 170 / p.t, 14);
  const cx = 210; const top = 62;
  const X = (x) => cx + x * sc; const Y = (y) => top + y * sc;
  const x0 = cx - (worldW / 2) * sc; const wPx = worldW * sc;
  // pelat
  g.appendChild(el('rect', { x: x0, y: top, width: wPx, height: p.t * sc, ...PLATE }));
  // alur: terisi atau kosong
  const fill = opt.filled === false ? { fill: 'var(--bg)', stroke: 'var(--text)', 'stroke-width': 1.5 } : { ...WELD };
  for (const poly of s.polygons) g.appendChild(el('polygon', { points: poly.map((q) => `${X(q.x).toFixed(1)},${Y(q.y).toFixed(1)}`).join(' '), ...fill }));
  // dimensi tebal
  // dimensi tebal di dalam pelat (di luar pelat bisa terpotong tepi gambar)
  const dx = x0 + 12;
  const tc = opt.hl === 't' ? 'var(--accent)' : 'var(--text)';
  g.appendChild(el('line', { x1: dx, x2: dx, y1: Y(0), y2: Y(p.t), stroke: tc, 'stroke-width': opt.hl === 't' ? 2.6 : 1.2 }));
  g.appendChild(el('line', { x1: dx - 4, x2: dx + 4, y1: Y(0), y2: Y(0), stroke: tc }));
  g.appendChild(el('line', { x1: dx - 4, x2: dx + 4, y1: Y(p.t), y2: Y(p.t), stroke: tc }));
  g.appendChild(el('text', { x: dx + 7, y: Y(p.t / 2) + 4, 'text-anchor': 'start', fill: tc, 'font-weight': opt.hl === 't' ? 700 : 400 }, `t = ${fmt(p.t, 0)}`));
  g.appendChild(el('text', { x: 210, y: 24, 'text-anchor': 'middle', 'font-weight': 700 }, `${KINDS[kind]}`));
  return { g, X, Y, sc, s };
}

/* ---------- 2. Anatomi ---------- */
const ANAT = {
  alpha: ['Sudut apit α', 'Sudut antara kedua bidang tepi yang dipotong miring (bidang fusi). Untuk alur V tunggal simetris, α = dua kali sudut bevel. Sudut yang sempit menghemat logam las tetapi mempersulit akses ke akar.'],
  beta: ['Sudut bevel β', 'Sudut antara bidang tepi yang dimiringkan dan garis tegak lurus permukaan pelat. Pada alur V simetris β = α / 2.'],
  b: ['Celah akar b', 'Jarak antara kedua pelat di akar sambungan. Celah memberi ruang bagi busur untuk menembus akar. Celah nol membuat penetrasi sulit. Pada ISO 9692-1, celah diukur setelah pengelasan tack.'],
  c: ['Tinggi akar c (root face)', 'Bagian tepi di akar yang tidak dimiringkan. Menahan panas busur pada lapisan akar agar pelat tidak bolong.'],
  h: ['Kedalaman alur h', 'Tinggi bagian yang dimiringkan: h = t − c untuk alur V tunggal. Alur inilah yang diisi lapisan-lapisan las.'],
  t: ['Tebal pelat t', 'Tebal pelat yang disambung. Menentukan bentuk alur yang layak: makin tebal, makin perlu bevel dan alur ganda.'],
};
let anPart = null;
function renderAnat() {
  const p = { t: 20, alpha: 60, b: 2, c: 2 };
  const { g, X, Y, s } = drawGroove($('svgAnat'), 'V', p, { filled: false, hl: anPart });
  const h = p.t - p.c;
  const gp = p.b / 2;
  const w = h * Math.tan((p.alpha / 2) * Math.PI / 180);
  const C = (part) => (anPart === part ? 'var(--accent)' : 'var(--muted)');
  const W = (part) => (anPart === part ? 3.4 : 1.5);
  // α: dua bidang fusi
  g.appendChild(el('line', { x1: X(-gp - w), y1: Y(0), x2: X(-gp), y2: Y(h), stroke: anPart === 'alpha' || anPart === 'beta' ? 'var(--accent)' : 'var(--text)', 'stroke-width': anPart === 'alpha' ? 3.4 : 2 }));
  g.appendChild(el('line', { x1: X(gp + w), y1: Y(0), x2: X(gp), y2: Y(h), stroke: anPart === 'alpha' ? 'var(--accent)' : 'var(--text)', 'stroke-width': anPart === 'alpha' ? 3.4 : 2 }));
  g.appendChild(el('text', { x: X(0), y: Y(0) - 8, 'text-anchor': 'middle', fill: C('alpha'), 'font-weight': 700 }, `α = ${p.alpha}°`));
  // β: garis tegak dari titik akar-atas alur dan sudut ke sisi kiri
  g.appendChild(el('line', { x1: X(-gp), y1: Y(h), x2: X(-gp), y2: Y(0), stroke: C('beta'), 'stroke-width': anPart === 'beta' ? 2.4 : 1, 'stroke-dasharray': '4 3' }));
  g.appendChild(el('text', { x: X(-gp) + 6, y: Y(h * 0.55), 'text-anchor': 'start', fill: C('beta'), 'font-weight': anPart === 'beta' ? 700 : 400 }, `β = ${p.alpha / 2}°`));
  // b: celah di bawah
  g.appendChild(el('line', { x1: X(-gp), y1: Y(p.t) + 12, x2: X(gp), y2: Y(p.t) + 12, stroke: C('b'), 'stroke-width': W('b') }));
  g.appendChild(el('text', { x: X(0), y: Y(p.t) + 28, 'text-anchor': 'middle', fill: C('b'), 'font-weight': anPart === 'b' ? 700 : 400 }, `b = ${p.b} mm`));
  // c: tinggi akar di sisi kanan
  g.appendChild(el('line', { x1: X(gp) + 14, y1: Y(h), x2: X(gp) + 14, y2: Y(p.t), stroke: C('c'), 'stroke-width': W('c') }));
  g.appendChild(el('text', { x: X(gp) + 22, y: Y(h + p.c / 2) + 4, fill: C('c'), 'font-weight': anPart === 'c' ? 700 : 400 }, `c = ${p.c} mm`));
  // h: kedalaman alur di sisi kanan atas
  const hx = X(gp + w) + 18;
  g.appendChild(el('line', { x1: hx, y1: Y(0), x2: hx, y2: Y(h), stroke: C('h'), 'stroke-width': W('h') }));
  g.appendChild(el('text', { x: hx + 8, y: Y(h / 2) + 4, fill: C('h'), 'font-weight': anPart === 'h' ? 700 : 400 }, `h = ${h} mm`));
  $('anatBtns').querySelectorAll('button').forEach((b) => b.classList.toggle('right', b.dataset.k === anPart));
  $('anatInfo').innerHTML = anPart ? `<b>${ANAT[anPart][0]}.</b> ${ANAT[anPart][1]}` : 'Pilih salah satu istilah di atas.';
}
$('anatBtns').innerHTML = Object.entries(ANAT).map(([k, v]) => `<button type="button" class="btn-opt" data-k="${k}" style="padding:6px 10px">${v[0]}</button>`).join('');
$('anatBtns').querySelectorAll('button').forEach((b) => b.addEventListener('click', () => { anPart = b.dataset.k; renderAnat(); }));

/* ---------- 3. Kalkulator volume ---------- */
const G = { kind: $('gKind'), t: $('gT'), a: $('gA'), b: $('gB'), c: $('gC'), fill: $('gFill') };
G.kind.innerHTML = Object.entries(KINDS).map(([k, v]) => `<option value="${k}">${v}</option>`).join('');
G.kind.value = 'V';

function renderGroove() {
  const kind = G.kind.value;
  const p = { t: +G.t.value, alpha: +G.a.value, b: +G.b.value, c: +G.c.value };
  $('gTo').textContent = `${fmt(p.t, 0)} mm`; $('gAo').textContent = `${fmt(p.alpha, 0)}°`;
  $('gBo').textContent = `${fmt(p.b, 1)} mm`; $('gCo').textContent = `${fmt(p.c, 1)} mm`;
  // untuk alur I sudut dan tinggi akar tidak dipakai
  G.a.disabled = kind === 'I'; G.c.disabled = kind === 'I';
  const errs = validateGroove(kind, p);
  if (kind === 'I' && p.b === 0) errs.push('Alur I dengan celah 0 tidak punya penampang untuk diisi. Beri celah akar.');
  $('gErr').innerHTML = errs.map((e) => `<div class="alert">${e}</div>`).join('');
  if (errs.length) { $('gRes').innerHTML = ''; $('gCmp').innerHTML = ''; $('gSteps').innerHTML = ''; $('svgGroove').innerHTML = ''; return; }
  const out = drawGroove($('svgGroove'), kind, p, { filled: G.fill.checked });
  const s = out.s;
  const mass = massPerMeter(s.area);
  $('gRes').innerHTML = [
    ['Luas penampang alur', fmt(s.area, 1), 'mm²'],
    ['Logam las per meter', fmt(mass, 2), 'kg/m (alur saja)'],
    ['Lebar alur di permukaan', fmt(2 * s.halfWidthTop, 1), 'mm'],
  ].map(([k, v, u]) => `<div class="stat"><div class="k">${k}</div><div class="v">${v}</div><div class="u">${u}</div></div>`).join('');

  // perbandingan bentuk pada ukuran yang sama
  const rows = [];
  for (const k of ['I', 'V', 'X']) {
    const pp = k === 'I' ? { ...p, alpha: 0, c: 0 } : p;
    const e = validateGroove(k, pp);
    if (k === 'I' && pp.b === 0) continue;
    if (e.length) continue;
    const a = grooveSection(k, pp).area;
    rows.push({ k, a, m: massPerMeter(a) });
  }
  const base = rows.find((r) => r.k === 'V');
  $('gCmp').innerHTML = `<table class="map"><thead><tr><th>Bentuk alur (ukuran sama)</th><th>Luas (mm²)</th><th>Logam las (kg/m)</th><th>Dibanding V</th></tr></thead><tbody>${rows.map((r) => `<tr${r.k === kind ? ' style="font-weight:700"' : ''}><td>${KINDS[r.k]}${r.k === 'I' && p.t > 6 ? ' <span style="color:var(--bad)">(tidak layak pada tebal ini)</span>' : ''}</td><td>${fmt(r.a, 1)}</td><td>${fmt(r.m, 2)}</td><td>${base ? `${fmt((r.a / base.a) * 100, 0)}%` : '–'}</td></tr>`).join('')}</tbody></table>`;

  // langkah hitung
  const steps = [];
  const tan = Math.tan((p.alpha / 2) * Math.PI / 180);
  if (kind === 'I') {
    steps.push(`<b>Luas.</b> Celah dikali tebal.<span class="eq">A = b · t = ${fmt(p.b, 1)} · ${fmt(p.t, 0)} = ${fmt(s.area, 1)} mm²</span>`);
    if (p.t > 6) steps.push('<span style="color:var(--bad)">Alur I tanpa bevel umumnya hanya dipakai pada pelat tipis. Pada pelat setebal ini busur tidak akan menembus, dan alur V atau X yang dipakai.</span>');
  } else if (kind === 'V') {
    const h = p.t - p.c;
    steps.push(`<b>Kedalaman alur.</b><span class="eq">h = t − c = ${fmt(p.t, 0)} − ${fmt(p.c, 1)} = ${fmt(h, 1)} mm</span>`);
    steps.push(`<b>Pelebaran tiap sisi.</b><span class="eq">w = h · tan(α/2) = ${fmt(h, 1)} · tan(${fmt(p.alpha / 2, 1)}°) = ${fmt(h * tan, 2)} mm</span>`);
    steps.push(`<b>Luas.</b> Trapesium alur (lebar bawah b, lebar atas b + 2w) ditambah celah di tinggi akar.<span class="eq">A = h · (b + w) + b · c = ${fmt(h, 1)} · (${fmt(p.b, 1)} + ${fmt(h * tan, 2)}) + ${fmt(p.b, 1)} · ${fmt(p.c, 1)} = ${fmt(s.area, 1)} mm²</span>`);
  } else {
    const h = (p.t - p.c) / 2;
    steps.push(`<b>Kedalaman tiap alur.</b> Dua alur simetris membagi dua bagian yang dimiringkan.<span class="eq">h = (t − c) / 2 = (${fmt(p.t, 0)} − ${fmt(p.c, 1)}) / 2 = ${fmt(h, 2)} mm</span>`);
    steps.push(`<b>Pelebaran tiap sisi.</b><span class="eq">w = h · tan(α/2) = ${fmt(h * tan, 2)} mm</span>`);
    steps.push(`<b>Luas.</b> Dua trapesium ditambah celah di tinggi akar.<span class="eq">A = 2 · h · (b + w) + b · c = ${fmt(s.area, 1)} mm²</span>`);
  }
  steps.push(`<b>Massa per meter.</b> Luas × 1000 mm × massa jenis baja (7,85 × 10⁻⁶ kg/mm³).<span class="eq">m = ${fmt(s.area, 1)} · 1000 · 7,85×10⁻⁶ = ${fmt(mass, 2)} kg/m</span>`);
  if (kind !== 'I' && validateGroove('X', p).length === 0) {
    steps.push(`<b>Penghematan alur X dibanding V</b> pada ukuran yang sama: <b>${fmt(xSavingPercent(p), 0)}%</b>.`);
  }
  $('gSteps').innerHTML = steps.map((t) => `<li>${t}</li>`).join('');
}
Object.values(G).forEach((e) => { e.addEventListener('input', renderGroove); e.addEventListener('change', renderGroove); });

/* ---------- 4. Las sudut ganda atau penetrasi penuh ---------- */
function renderFull() {
  const grade = $('fGrade').value;
  const t = +$('fT').value;
  $('fTo').textContent = `${fmt(t, 0)} mm`;
  const f = fullStrengthThroat(grade, t);
  const area = doubleFilletArea(f.z);
  const pp = { t, alpha: 60, b: 2, c: 2 };
  const v = grooveSection('V', pp).area; const x = grooveSection('X', pp).area;
  $('fRes').innerHTML = [
    ['Kuat leleh pelat per mm', fmt(f.plate, 0), 'N/mm (fy · t)'],
    ['Throat las sudut ganda yang perlu', fmt(f.a, 2), `mm (${fmt(f.a / t, 2)} · t)`],
    ['Leg yang perlu z', fmt(f.z, 2), 'mm'],
  ].map(([k, val, u]) => `<div class="stat"><div class="k">${k}</div><div class="v">${val}</div><div class="u">${u}</div></div>`).join('');
  $('fCmp').innerHTML = `<table class="map"><thead><tr><th>Cara menyambung (pelat ${fmt(t, 0)} mm)</th><th>Logam las (mm²)</th><th>Dibanding V</th><th>Persiapan tepi</th></tr></thead><tbody>
    <tr><td>Dua las sudut berkekuatan penuh</td><td>${fmt(area, 0)}</td><td>${fmt((area / v) * 100, 0)}%</td><td>Tidak perlu bevel</td></tr>
    <tr><td>Alur V penetrasi penuh (contoh α 60°, b 2, c 2)</td><td>${fmt(v, 0)}</td><td>100%</td><td>Bevel satu sisi</td></tr>
    <tr><td>Alur X penetrasi penuh (contoh sama)</td><td>${fmt(x, 0)}</td><td>${fmt((x / v) * 100, 0)}%</td><td>Bevel dua sisi</td></tr></tbody></table>`;
  $('fSteps').innerHTML = [
    `<b>Kapasitas pelat per mm lebar</b> (γM0 = 1,0).<span class="eq">Fpelat = fy · t = ${FYTXT[grade]} · ${fmt(t, 0)} = ${fmt(f.plate, 0)} N/mm</span>`,
    `<b>Kuat geser rancangan las</b> (metode sederhana EN 1993-1-8).<span class="eq">fvw,d = fu / (√3 · βw · γM2) = ${fmt(f.fvwd, 1)} N/mm²</span>`,
    `<b>Throat untuk dua las</b> agar kapasitasnya sama dengan pelat.<span class="eq">2 · fvw,d · a = Fpelat → a = ${fmt(f.plate, 0)} / (2 · ${fmt(f.fvwd, 1)}) = ${fmt(f.a, 2)} mm,  z = a · √2 = ${fmt(f.z, 2)} mm</span>`,
    `<b>Logam las dua las sudut.</b> Dua segitiga siku-siku sama kaki.<span class="eq">A = 2 · z²/2 = z² = ${fmt(f.z, 2)}² = ${fmt(area, 0)} mm²</span>`,
  ].map((t2) => `<li>${t2}</li>`).join('');
}
const FYTXT = { S235: 235, S275: 275, S355: 355 };
['fGrade', 'fT'].forEach((id) => { $(id).addEventListener('input', renderFull); $(id).addEventListener('change', renderFull); });

renderType(); renderAnat(); renderGroove(); renderFull();

mountQuiz($('quiz'), [
  {
    q: 'Pelat 20 mm disambung dengan alur V (α 60°, celah 2 mm, tinggi akar 2 mm), lalu diganti alur X dengan ukuran yang sama. Volume logam las turun sekitar...',
    options: ['5%', '40%', '90%'],
    answer: 1,
    why: 'Pada contoh ini luas alur turun dari 227 mm² menjadi 134 mm², sekitar 41%. Penghematan alur X makin besar pada pelat makin tebal karena volume alur V tumbuh dengan kuadrat tebal.',
  },
  {
    q: 'Sudut apit alur V dipersempit dari 60° menjadi 40°. Dampak utamanya...',
    options: ['Logam las lebih sedikit, tetapi akses ke akar lebih sulit dan risiko kurang fusi dinding samping naik', 'Tidak ada pengaruh', 'Las pasti lebih kuat'],
    answer: 0,
    why: 'Sudut sempit memperkecil volume (227 menjadi 158 mm² pada contoh), tetapi busur sulit mencapai akar dan dinding samping. Sudut ditentukan oleh akses, bukan hanya oleh penghematan.',
  },
  {
    q: 'Sambungan mana yang paling berisiko mengalami lamellar tearing bila ditarik tegak lurus pelat?',
    options: ['Sambungan tumpul pelat sebidang', 'Sambungan T atau silang yang meneruskan tarik lewat tebal pelat dasar', 'Sambungan tepi'],
    answer: 1,
    why: 'Pelat baja lebih lemah dan kurang ulet pada arah ketebalannya. Beban yang melewati tebal pelat, seperti pada sambungan T dan silang, dapat membuka retak berlapis di dalam pelat.',
  },
  {
    q: 'Menurut EN 1993-1-8, kuat rancangan las tumpul penetrasi penuh sama dengan...',
    options: ['Setengah kuat pelat', 'Kuat pelat yang lebih lemah dari dua pelat yang disambung', 'Kuat las sudut dengan leg sama dengan tebal'],
    answer: 1,
    why: 'Las tumpul penetrasi penuh dianggap sama kuat dengan bagian yang lebih lemah dari pelat yang disambung (pasal 4.7.1). Karena itu sering dipilih bila sambungan harus sekuat pelat.',
  },
  {
    q: 'Leg las sudut dinaikkan dua kali lipat. Kapasitas las dan volume logam lasnya menjadi sekitar...',
    options: ['Kapasitas 2 kali, volume 4 kali', 'Kapasitas 4 kali, volume 2 kali', 'Keduanya 2 kali'],
    answer: 0,
    why: 'Kapasitas sebanding dengan throat, jadi dua kali. Luas segitiga las sebanding dengan z², jadi empat kali. Leg yang berlebihan boros dan menambah distorsi.',
  },
  {
    q: 'Pada alur V tunggal simetris dengan sudut apit 60°, sudut bevel β setiap pelat adalah...',
    options: ['60°', '30°', '120°'],
    answer: 1,
    why: 'Sudut apit adalah sudut antara kedua bidang fusi, sama dengan dua kali sudut bevel. Jadi β = α / 2 = 30°.',
  },
]);
