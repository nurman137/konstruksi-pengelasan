import { filletCapacity } from './calc.js';
import { $, fmt, mountQuiz } from './ui.js';

const NS = 'http://www.w3.org/2000/svg';
const inp = { z: $('z'), l: $('l'), n: $('n'), grade: $('grade'), F: $('F') };
const svg = $('sec');

function el(name, attrs = {}, text) {
  const e = document.createElementNS(NS, name);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  if (text !== undefined) e.textContent = text;
  return e;
}

/** Penampang sambungan T dengan dua las sudut sama kaki. */
function drawSection(z, a) {
  svg.innerHTML = '';
  const k = 7; // px per mm
  const s = z * k;
  const cx = 120;
  const base = 140; // permukaan atas pelat dasar
  const tw = 20; // tebal pelat tegak (gambar)
  const xl = cx - tw / 2;
  const xr = cx + tw / 2;

  // pelat dasar dan pelat tegak
  svg.appendChild(el('rect', { x: 15, y: base, width: 210, height: 22, fill: 'var(--muted)', opacity: 0.35, stroke: 'var(--muted)' }));
  svg.appendChild(el('rect', { x: xl, y: 18, width: tw, height: base - 18, fill: 'var(--muted)', opacity: 0.35, stroke: 'var(--muted)' }));

  // las kanan dan kiri
  svg.appendChild(el('polygon', { points: `${xr},${base} ${xr},${base - s} ${xr + s},${base}`, fill: 'var(--accent)', opacity: 0.8, stroke: 'var(--accent)' }));
  svg.appendChild(el('polygon', { points: `${xl},${base} ${xl},${base - s} ${xl - s},${base}`, fill: 'var(--accent)', opacity: 0.8, stroke: 'var(--accent)' }));

  // throat pada las kanan: dari akar tegak lurus ke sisi miring
  const tx = xr + s / 2;
  const ty = base - s / 2;
  svg.appendChild(el('line', { x1: xr, y1: base, x2: tx, y2: ty, stroke: 'var(--blue)', 'stroke-width': 2.5 }));
  svg.appendChild(el('text', { x: tx + 4, y: ty - 4, fill: 'var(--blue)', 'font-weight': 700 }, `a = ${fmt(a, 2)} mm`));
  // leg
  svg.appendChild(el('text', { x: xr + s / 2 - 10, y: base + 16, class: 'muted' }, `leg z = ${fmt(z, 1)} mm`));
  svg.appendChild(el('text', { x: 20, y: 182, class: 'muted' }, 'a = z / √2 ≈ 0,707 · z'));
}

function render() {
  const z = parseFloat(inp.z.value);
  const l = parseFloat(inp.l.value);
  const n = parseInt(inp.n.value, 10);
  const F = parseFloat(inp.F.value);
  const grade = inp.grade.value;

  $('zo').textContent = `${fmt(z, 1)} mm`;
  $('lo').textContent = `${fmt(l, 0)} mm`;
  $('no').textContent = `${n}`;
  $('Fo').textContent = `${fmt(F, 0)} kN`;

  const c = filletCapacity({ z, l, n, grade });
  drawSection(z, c.a);

  const util = c.totalKN > 0 ? F / c.totalKN : 0;
  $('results').innerHTML = [
    ['Throat a', fmt(c.a, 2), 'mm'],
    ['Kekuatan geser rancangan fvw,d', fmt(c.fvwd, 1), 'MPa (N/mm²)'],
    ['Kapasitas per mm las', fmt(c.perMm, 0), 'N/mm'],
    ['Kapasitas total', fmt(c.totalKN, 1), 'kN'],
  ].map(([k, v, u]) => `<div class="stat"><div class="k">${k}</div><div class="v">${v}</div><div class="u">${u}</div></div>`).join('');

  const bar = $('bar');
  bar.style.width = `${Math.min(util, 1.2) / 1.2 * 100}%`;
  bar.style.background = util <= 1 ? 'var(--good)' : 'var(--bad)';
  const v = $('verdict');
  v.innerHTML = util <= 1
    ? `Beban ${fmt(F, 0)} kN dibanding kapasitas ${fmt(c.totalKN, 1)} kN: pemanfaatan <b style="color:var(--good)">${fmt(util * 100, 0)}%</b>. Las memadai untuk beban ini.`
    : `Beban ${fmt(F, 0)} kN melebihi kapasitas ${fmt(c.totalKN, 1)} kN: pemanfaatan <b style="color:var(--bad)">${fmt(util * 100, 0)}%</b>. Perbesar leg, perpanjang las, atau tambah jumlah las.`;

  const warns = [];
  if (!c.okA) warns.push(`Throat ${fmt(c.a, 2)} mm kurang dari ${c.aMin} mm. Las sudut setipis ini umumnya tidak dianjurkan untuk las struktural.`);
  if (!c.okL) warns.push(`Panjang efektif ${fmt(l, 0)} mm kurang dari ${fmt(c.lMin, 0)} mm (yang terbesar antara 30 mm dan 6a). Las sependek ini tidak dihitung sebagai penahan beban.`);
  $('warns').innerHTML = warns.map((w) => `<div class="alert">${w}</div>`).join('');

  $('steps').innerHTML = [
    `<b>Throat dari leg.</b> Pada las sudut sama kaki, throat adalah tinggi segitiga las dari akar ke sisi miring.
      <span class="eq">a = z / √2 = ${fmt(z, 1)} / 1,414 = ${fmt(c.a, 2)} mm</span>`,
    `<b>Kekuatan geser rancangan bahan las.</b> Memakai fu = ${c.fu} MPa, faktor korelasi βw = ${c.bw} untuk ${grade}, dan faktor keamanan γM2 = ${c.gammaM2}.
      <span class="eq">fvw,d = fu / (√3 · βw · γM2)\n       = ${c.fu} / (1,732 · ${c.bw} · ${c.gammaM2}) = ${fmt(c.fvwd, 1)} N/mm²</span>`,
    `<b>Kapasitas per mm panjang.</b> Kekuatan dikalikan luas throat per mm (a × 1 mm).
      <span class="eq">Fw,Rd per mm = fvw,d · a = ${fmt(c.fvwd, 1)} · ${fmt(c.a, 2)} = ${fmt(c.perMm, 0)} N/mm</span>`,
    `<b>Kapasitas total.</b> Kalikan dengan panjang efektif dan jumlah las, lalu ubah ke kN (bagi 1000).
      <span class="eq">Fw,Rd = ${fmt(c.perMm, 0)} · ${fmt(l, 0)} · ${n} / 1000 = ${fmt(c.totalKN, 1)} kN</span>`,
    `<b>Bandingkan dengan beban.</b>
      <span class="eq">F / Fw,Rd = ${fmt(F, 0)} / ${fmt(c.totalKN, 1)} = ${fmt(util, 2)}   (harus ≤ 1,00)</span>`,
  ].map((t) => `<li>${t}</li>`).join('');
}

Object.values(inp).forEach((i) => i.addEventListener('input', render));
render();

mountQuiz($('quiz'), [
  {
    q: 'Leg las dinaikkan dari 6 mm menjadi 12 mm (dua kali). Kapasitas las per mm panjang menjadi sekitar...',
    options: ['Setengahnya', 'Dua kali lipat', 'Empat kali lipat'],
    answer: 1,
    why: 'Kapasitas sebanding dengan throat a, dan a sebanding dengan z. Leg dua kali berarti throat dua kali, jadi kapasitas dua kali. Volume las, di sisi lain, naik sekitar empat kali, sehingga leg yang berlebihan itu mahal.',
  },
  {
    q: 'Bagian las sudut mana yang dipakai untuk menghitung kekuatan?',
    options: ['Leg (kaki las)', 'Throat (tinggi efektif dari akar)', 'Lebar permukaan las'],
    answer: 1,
    why: 'Bidang gagal pada las sudut ada di throat, yaitu bidang tersempit yang melewati akar las. Karena itu hitungan memakai a, bukan z.',
  },
  {
    q: 'Mengganti mutu baja dari S235 ke S355 tetapi memakai ukuran las yang sama. Kapasitas las...',
    options: ['Naik, karena fu dan βw ikut berubah', 'Tetap persis sama', 'Turun'],
    answer: 0,
    why: 'Pada metode ini kapasitas bergantung pada fu/βw. Ke S355 nilai fu naik (360 → 470 MPa) dan βw ikut naik (0,8 → 0,9), jadi hasil bersihnya naik, tetapi tidak sebanding dengan kenaikan kekuatan luluh.',
  },
]);
