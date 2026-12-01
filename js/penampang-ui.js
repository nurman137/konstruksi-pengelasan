import { rect, hollowRect, iSection, bendingStress } from './section.js';
import { $, fmt, mountQuiz } from './ui.js';

const NS = 'http://www.w3.org/2000/svg';
const el = (name, attrs = {}, text) => {
  const e = document.createElementNS(NS, name);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  if (text !== undefined) e.textContent = text;
  return e;
};

const SHAPES = {
  rect: {
    params: [['b', 'Lebar b', 10, 200, 5, 50], ['h', 'Tinggi h', 10, 300, 5, 100]],
    calc: (p) => rect(p),
  },
  hollow: {
    params: [['b', 'Lebar luar b', 40, 200, 5, 100], ['h', 'Tinggi luar h', 40, 300, 5, 150], ['t', 'Tebal dinding t', 2, 20, 1, 6]],
    calc: (p) => hollowRect(p),
  },
  isec: {
    params: [['bf', 'Lebar sayap bf', 40, 200, 5, 100], ['tf', 'Tebal sayap tf', 4, 30, 1, 10], ['h', 'Tinggi total h', 60, 400, 5, 200], ['tw', 'Tebal badan tw', 4, 20, 1, 8]],
    calc: (p) => iSection(p),
  },
};

const state = { shape: 'rect', vals: {} };

function buildSliders() {
  const sp = SHAPES[state.shape].params;
  state.vals = {};
  $('sliders').innerHTML = sp.map(([k, label, min, max, step, val]) => {
    state.vals[k] = val;
    return `<div class="ctl"><label for="p_${k}">${label} <output id="o_${k}">${val} mm</output></label><input id="p_${k}" data-k="${k}" type="range" min="${min}" max="${max}" step="${step}" value="${val}"></div>`;
  }).join('');
  $('sliders').querySelectorAll('input').forEach((i) => i.addEventListener('input', () => {
    state.vals[i.dataset.k] = +i.value;
    render();
  }));
}

function valid(vals) {
  try { SHAPES[state.shape].calc(vals); return true; } catch (_) { return false; }
}

function draw(p, scaleBase) {
  const svg = $('svgSec');
  svg.innerHTML = '';
  const g = el('g');
  svg.appendChild(g);
  const W = 360; const H = 240;
  const fill = { fill: 'var(--accent)', opacity: 0.75, stroke: 'var(--accent)' };
  const hh = state.shape === 'rect' || state.shape === 'hollow' ? p.h : p.h;
  const ww = state.shape === 'isec' ? p.bf : p.b;
  const sc = Math.min((W - 90) / ww, (H - 60) / hh);
  const cx = W / 2; const cy = H / 2 - 4;
  const X = (x) => cx + x * sc; const Y = (y) => cy + y * sc;
  // sumbu netral
  g.appendChild(el('line', { x1: 14, x2: W - 14, y1: cy, y2: cy, class: 'axis', 'stroke-dasharray': '6 3' }));
  g.appendChild(el('text', { x: 16, y: cy - 4, class: 'muted' }, 'sumbu netral'));
  if (state.shape === 'rect') {
    g.appendChild(el('rect', { x: X(-p.b / 2), y: Y(-p.h / 2), width: p.b * sc, height: p.h * sc, ...fill }));
  } else if (state.shape === 'hollow') {
    const bi = p.b - 2 * p.t; const hi = p.h - 2 * p.t;
    const d = `M${X(-p.b / 2)},${Y(-p.h / 2)} h${p.b * sc} v${p.h * sc} h${-p.b * sc} Z M${X(-bi / 2)},${Y(-hi / 2)} h${bi * sc} v${hi * sc} h${-bi * sc} Z`;
    g.appendChild(el('path', { d, 'fill-rule': 'evenodd', ...fill }));
  } else {
    g.appendChild(el('rect', { x: X(-p.bf / 2), y: Y(-p.h / 2), width: p.bf * sc, height: p.tf * sc, ...fill }));
    g.appendChild(el('rect', { x: X(-p.bf / 2), y: Y(p.h / 2 - p.tf), width: p.bf * sc, height: p.tf * sc, ...fill }));
    g.appendChild(el('rect', { x: X(-p.tw / 2), y: Y(-p.h / 2 + p.tf), width: p.tw * sc, height: (p.h - 2 * p.tf) * sc, ...fill }));
  }
  // dimensi tinggi dan lebar
  g.appendChild(el('text', { x: Math.min(X(ww / 2) + 8, W - 60), y: Y(-hh / 2) + 12, class: 'muted' }, `h = ${fmt(hh, 0)}`));
  g.appendChild(el('text', { x: cx - 22, y: Y(hh / 2) + 16, class: 'muted' }, `${state.shape === 'isec' ? 'bf' : 'b'} = ${fmt(ww, 0)}`));
}

function stepsFor(p, r) {
  const f = (x) => fmt(x, 0);
  if (state.shape === 'rect') {
    return [
      `<b>Luas.</b><span class="eq">A = b · h = ${f(p.b)} · ${f(p.h)} = ${f(r.A)} mm²</span>`,
      `<b>Momen inersia.</b> Tinggi dipangkatkan tiga.<span class="eq">I = b · h³ / 12 = ${f(p.b)} · ${f(p.h)}³ / 12 = ${f(r.I)} mm⁴</span>`,
      `<b>Modulus penampang.</b> W = I dibagi jarak serat terjauh (h/2).<span class="eq">W = I / (h/2) = b · h² / 6 = ${f(r.W)} mm³</span>`,
    ];
  }
  if (state.shape === 'hollow') {
    const bi = p.b - 2 * p.t; const hi = p.h - 2 * p.t;
    return [
      `<b>Ukuran bagian dalam.</b><span class="eq">bi = b − 2t = ${f(bi)} mm,  hi = h − 2t = ${f(hi)} mm</span>`,
      `<b>Luas.</b> Luas luar dikurangi lubang.<span class="eq">A = b·h − bi·hi = ${f(r.A)} mm²</span>`,
      `<b>Momen inersia.</b> I luar dikurangi I lubang.<span class="eq">I = (b·h³ − bi·hi³) / 12 = ${f(r.I)} mm⁴</span>`,
      `<b>Modulus penampang.</b><span class="eq">W = I / (h/2) = ${f(r.W)} mm³</span>`,
    ];
  }
  const hw = p.h - 2 * p.tf;
  return [
    `<b>Tinggi badan.</b><span class="eq">hw = h − 2·tf = ${f(hw)} mm</span>`,
    `<b>Luas.</b> Dua sayap ditambah badan.<span class="eq">A = 2·bf·tf + hw·tw = ${f(r.A)} mm²</span>`,
    `<b>Momen inersia.</b> Kotak luar dikurangi dua ruang kosong di samping badan.<span class="eq">I = (bf·h³ − (bf − tw)·hw³) / 12 = ${f(r.I)} mm⁴</span>`,
    `<b>Modulus penampang.</b><span class="eq">W = I / (h/2) = ${f(r.W)} mm³</span>`,
  ];
}

function render() {
  const p = state.vals;
  $('sliders').querySelectorAll('input').forEach((i) => { $('o_' + i.dataset.k).textContent = `${i.value} mm`; });
  if (!valid(p)) {
    $('results').innerHTML = '<div class="alert">Dimensi tidak valid: tebal dinding atau sayap terlalu besar dibanding ukuran penampang.</div>';
    return;
  }
  const r = SHAPES[state.shape].calc(p);
  draw(p);
  $('results').innerHTML = [
    ['Luas A', fmt(r.A, 0), 'mm²'],
    ['Momen inersia I', fmt(r.I, 0), 'mm⁴'],
    ['Modulus penampang W', fmt(r.W, 0), 'mm³'],
  ].map(([k, val, u]) => `<div class="stat"><div class="k">${k}</div><div class="v">${val}</div><div class="u">${u}</div></div>`).join('');
  $('steps').innerHTML = stepsFor(p, r).map((t) => `<li>${t}</li>`).join('');

  // orientasi: hanya bermakna untuk pelat persegi panjang
  const b = state.shape === 'rect' ? p.b : 50;
  const h = state.shape === 'rect' ? p.h : 100;
  const up = rect({ b, h }); const flat = rect({ b: h, h: b });
  $('orient').innerHTML = [
    [`Berdiri (b = ${fmt(b, 0)}, h = ${fmt(h, 0)})`, fmt(up.W, 0), 'mm³ (W)'],
    [`Rebah (b = ${fmt(h, 0)}, h = ${fmt(b, 0)})`, fmt(flat.W, 0), 'mm³ (W)'],
    ['Perbandingan', `${fmt(up.W / flat.W, 2)}×`, 'W berdiri dibanding rebah'],
  ].map(([k, val, u]) => `<div class="stat"><div class="k">${k}</div><div class="v">${val}</div><div class="u">${u}</div></div>`).join('');

  const M = +$('M').value;
  $('Mo').textContent = `${fmt(M, 0)} kN·m`;
  const sigma = bendingStress(M, r.W);
  $('stress').innerHTML = [
    ['Tegangan σ = M / W', fmt(sigma, 1), 'MPa'],
    ['Dibanding luluh S355', `${fmt((sigma / 355) * 100, 0)}%`, 'dari 355 MPa'],
  ].map(([k, val, u]) => `<div class="stat"><div class="k">${k}</div><div class="v">${val}</div><div class="u">${u}</div></div>`).join('');
  const ratio = sigma / 355;
  $('sbar').style.width = `${Math.min(ratio, 1.2) / 1.2 * 100}%`;
  $('sbar').style.background = ratio <= 0.6 ? 'var(--good)' : ratio <= 1 ? 'var(--warn)' : 'var(--bad)';
  $('sverdict').innerHTML = ratio <= 0.6
    ? `Tegangan ${fmt(sigma, 1)} MPa masih jauh di bawah luluh. Satuan: ${fmt(M, 0)} kN·m = ${fmt(M * 1e6, 0)} N·mm, dibagi ${fmt(r.W, 0)} mm³.`
    : ratio <= 1
      ? `Tegangan ${fmt(sigma, 1)} MPa mendekati luluh. Tanpa faktor keamanan, penampang ini sudah terlalu kecil untuk beban ini.`
      : `Tegangan ${fmt(sigma, 1)} MPa melewati luluh S355. Penampang gagal. Perbesar tinggi atau gunakan profil yang lebih efisien.`;
}

$('shape').addEventListener('change', () => { state.shape = $('shape').value; buildSliders(); render(); });
$('M').addEventListener('input', render);
buildSliders();
render();

mountQuiz($('quiz'), [
  {
    q: 'Balok persegi panjang. Tinggi h dijadikan dua kali (lebar tetap). W menjadi...',
    options: ['2 kali', '4 kali', '8 kali'],
    answer: 1,
    why: 'W = b·h²/6. Tinggi dikuadratkan, jadi 2² = 4 kali. Sedangkan I = b·h³/12 menjadi 2³ = 8 kali.',
  },
  {
    q: 'Lebar b dijadikan dua kali (tinggi tetap). W menjadi...',
    options: ['2 kali', '4 kali', 'Tetap'],
    answer: 0,
    why: 'Lebar hanya muncul sekali (pangkat satu) pada rumus W. Menambah lebar kurang efisien daripada menambah tinggi.',
  },
  {
    q: 'Satuan yang benar untuk momen inersia I adalah...',
    options: ['mm²', 'mm³', 'mm⁴'],
    answer: 2,
    why: 'I berasal dari luas × jarak², jadi panjang pangkat empat: mm⁴. W (I dibagi jarak) berpangkat tiga: mm³.',
  },
  {
    q: 'Dengan jumlah bahan yang sama, mengapa profil I lebih kuat menahan lentur daripada pelat solid?',
    options: ['Bahannya lebih keras', 'Bahan ditempatkan jauh dari sumbu netral, tempat tegangan terbesar', 'Karena dilas'],
    answer: 1,
    why: 'Tegangan lentur terbesar ada di serat terjauh. Sayap yang jauh dari sumbu netral menyumbang I yang besar, sedangkan bahan dekat sumbu netral hampir tidak bekerja.',
  },
]);
