import { directionalStrength, directionalGain, lapJoint, bracketGroup, requiredThroatFromForce } from './kekuatan-las.js';
import { weldDesignStrength } from './tegangan.js';
import { STEELS } from './calc.js';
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
const stat = ([k, v, u]) => `<div class="stat"><div class="k">${k}</div><div class="v">${v}</div><div class="u">${u}</div></div>`;

function arrow(g, x1, y1, x2, y2, color, width = 2.5) {
  const len = Math.hypot(x2 - x1, y2 - y1);
  if (len < 3) return;
  const ux = (x2 - x1) / len; const uy = (y2 - y1) / len;
  const hs = Math.min(9, len * 0.45);
  const bx = x2 - ux * hs; const by = y2 - uy * hs;
  g.appendChild(el('line', { x1, y1, x2: bx, y2: by, stroke: color, 'stroke-width': width }));
  g.appendChild(el('polygon', { points: `${x2},${y2} ${bx - uy * hs * 0.5},${by + ux * hs * 0.5} ${bx + uy * hs * 0.5},${by - ux * hs * 0.5}`, fill: color }));
}

/* ---------- 1. Arah beban ---------- */
function renderDir() {
  const grade = $('aGrade').value;
  const phi = +$('aPhi').value;
  const z = +$('aZ').value;
  $('aPhio').textContent = `${fmt(phi, 0)}°`; $('aZo').textContent = `${fmt(z, 1)} mm`;
  const a = z / Math.SQRT2;
  const simple = weldDesignStrength(grade);
  const dir = directionalStrength(grade, phi);
  const gain = directionalGain(grade, phi);
  const s = Math.sin((phi * Math.PI) / 180); const c = Math.cos((phi * Math.PI) / 180);

  // gambar throat: segitiga las, bidang throat, dan komponen tegangan untuk gaya 1 N/mm
  const svg = $('svgThroat');
  svg.innerHTML = '';
  const g = el('g');
  svg.appendChild(g);
  const sz = 100;
  const x0 = 70; const y0 = 150;
  g.appendChild(el('rect', { x: 20, y: y0, width: 200, height: 18, ...PLATE }));
  g.appendChild(el('rect', { x: x0 - 18, y: 30, width: 18, height: y0 - 30, ...PLATE }));
  g.appendChild(el('polygon', { points: `${x0},${y0} ${x0},${y0 - sz} ${x0 + sz},${y0}`, ...WELD, opacity: 0.55 }));
  g.appendChild(el('line', { x1: x0, y1: y0, x2: x0 + sz / 2, y2: y0 - sz / 2, stroke: 'var(--blue)', 'stroke-width': 3 }));
  // legenda di kiri atas, tidak di atas gambar
  g.appendChild(el('line', { x1: 150, y1: 34, x2: 176, y2: 34, stroke: 'var(--blue)', 'stroke-width': 3 }));
  g.appendChild(el('text', { x: 182, y: 38, fill: 'var(--blue)', 'font-weight': 700 }, 'throat a'));
  // komponen untuk gaya 1 N/mm: normal σ⊥ keluar dari throat, geser τ⊥ sepanjang throat, τ∥ ke luar bidang gambar
  const mx = x0 + sz / 2; const my = y0 - sz / 2;
  const nl = 46 * s;
  arrow(g, mx, my, mx + nl * Math.SQRT1_2, my - nl * Math.SQRT1_2, 'var(--accent)');
  g.appendChild(el('text', { x: mx + nl * Math.SQRT1_2 + 5, y: my - nl * Math.SQRT1_2 + 4, fill: 'var(--accent)', 'font-weight': 700 }, 'σ⊥'));
  const tl = 46 * s;
  arrow(g, mx, my + 10, mx - tl * Math.SQRT1_2, my + 10 + tl * Math.SQRT1_2, 'var(--good)');
  g.appendChild(el('text', { x: mx + 6, y: my + 26, fill: 'var(--good)', 'font-weight': 700 }, 'τ⊥'));
  // τ∥: lingkaran bertitik (keluar bidang gambar), ukuran sebanding cos φ
  const r = 4 + 14 * c;
  g.appendChild(el('circle', { cx: 205, cy: 96, r, fill: 'none', stroke: 'var(--bad)', 'stroke-width': 2.5 }));
  g.appendChild(el('circle', { cx: 205, cy: 96, r: 2.5, fill: 'var(--bad)' }));
  g.appendChild(el('text', { x: 205, y: 96 + r + 14, 'text-anchor': 'middle', fill: 'var(--bad)', 'font-weight': 700 }, 'τ∥'));
  g.appendChild(el('text', { x: 130, y: 16, 'text-anchor': 'middle', 'font-weight': 700 }, `Tegangan di throat, φ = ${fmt(phi, 0)}°`));

  // grafik kuat terhadap sudut
  const cs = $('svgCap');
  cs.innerHTML = '';
  const h = el('g');
  cs.appendChild(h);
  const L = 44; const R = 306; const T = 24; const B = 160;
  const ymin = 200; const ymax = 310;
  const X = (p) => L + (p / 90) * (R - L);
  const Y = (v) => B - ((v - ymin) / (ymax - ymin)) * (B - T);
  h.appendChild(el('text', { x: 160, y: 14, 'text-anchor': 'middle', 'font-weight': 700 }, `Kuat las (${grade}), N/mm² throat`));
  h.appendChild(el('line', { x1: L, x2: L, y1: T, y2: B, class: 'axis' }));
  h.appendChild(el('line', { x1: L, x2: R, y1: B, y2: B, class: 'axis' }));
  for (const v of [200, 250, 300]) {
    h.appendChild(el('line', { x1: L, x2: R, y1: Y(v), y2: Y(v), class: 'grid' }));
    h.appendChild(el('text', { x: L - 4, y: Y(v) + 4, 'text-anchor': 'end', class: 'muted' }, String(v)));
  }
  for (const p of [0, 30, 60, 90]) h.appendChild(el('text', { x: X(p), y: B + 14, 'text-anchor': 'middle', class: 'muted' }, `${p}°`));
  h.appendChild(el('text', { x: (L + R) / 2, y: B + 30, 'text-anchor': 'middle', class: 'muted' }, 'sudut φ antara gaya dan sumbu las'));
  h.appendChild(el('line', { x1: L, x2: R, y1: Y(simple), y2: Y(simple), stroke: 'var(--blue)', 'stroke-width': 2, 'stroke-dasharray': '6 4' }));
  h.appendChild(el('text', { x: R, y: Y(simple) + 14, 'text-anchor': 'end', fill: 'var(--blue)', 'font-weight': 700 }, `sederhana ${fmt(simple, 0)}`));
  const pts = [];
  for (let p = 0; p <= 90; p += 3) pts.push(`${X(p).toFixed(1)},${Y(directionalStrength(grade, p).cap).toFixed(1)}`);
  h.appendChild(el('polyline', { points: pts.join(' '), fill: 'none', stroke: 'var(--accent)', 'stroke-width': 2.5 }));
  h.appendChild(el('circle', { cx: X(phi), cy: Y(dir.cap), r: 5, fill: 'var(--accent)', stroke: 'var(--bg)', 'stroke-width': 2 }));
  h.appendChild(el('text', { x: Math.min(X(phi) + 8, R - 60), y: Y(dir.cap) - 8, fill: 'var(--accent)', 'font-weight': 700 }, `arah ${fmt(dir.cap, 0)}`));

  $('aRes').innerHTML = [
    ['Metode sederhana', fmt(simple, 1), 'N/mm² throat'],
    ['Metode arah pada φ ini', fmt(dir.cap, 1), `N/mm² · ${fmt(gain, 3)}× sederhana`],
    ['Kapasitas per mm las (arah)', fmt(dir.cap * a, 0), `N/mm, throat a = ${fmt(a, 2)} mm`],
    ['Kapasitas per mm las (sederhana)', fmt(simple * a, 0), 'N/mm'],
  ].map(stat).join('');
  const { fu, bw } = STEELS[grade];
  $('aSteps').innerHTML = [
    `<b>Tegangan di throat</b> untuk gaya F per mm pada sudut φ: komponen sejajar las memberi τ∥ = F·cos φ / a, dan komponen melintang memberi σ⊥ = τ⊥ = F·sin φ / (√2·a), karena bidang throat miring 45°.`,
    `<b>Syarat gabungan.</b><span class="eq">√(σ⊥² + 3(τ⊥² + τ∥²)) = F/a · √(3·cos²φ + 2·sin²φ) ≤ fu / (βw·γM2) = ${fu} / (${bw} · 1,25) = ${fmt(fu / (bw * 1.25), 1)} MPa</span>`,
    `<b>Kuat per throat.</b><span class="eq">F/a ≤ ${fmt(fu / (bw * 1.25), 1)} / √(3·cos²φ + 2·sin²φ) = ${fmt(dir.cap1, 1)} N/mm²</span>${dir.governs === 'normal' ? ` Syarat σ⊥ ≤ fu/γM2 yang menentukan: ${fmt(dir.cap2, 1)}.` : ' Syarat σ⊥ ≤ fu/γM2 tidak menentukan pada sudut ini.'}`,
    `<b>Perbandingan.</b> Pada φ = 0° (memanjang) hasilnya sama dengan metode sederhana, ${fmt(simple, 1)} N/mm². Pada φ = 90° (melintang) ${fmt(directionalStrength(grade, 90).cap, 1)} N/mm², ${fmt(directionalGain(grade, 90), 3)} kali lebih besar.`,
  ].map((t) => `<li>${t}</li>`).join('');
}
['aGrade', 'aPhi', 'aZ'].forEach((id) => { $(id).addEventListener('input', renderDir); $(id).addEventListener('change', renderDir); });

/* ---------- 2. Sambungan tumpang ---------- */
function renderLap() {
  const grade = $('lGrade').value;
  const b = +$('lB').value; const t = +$('lT').value; const z = +$('lZ').value; const F = +$('lF').value;
  $('lBo').textContent = `${fmt(b, 0)} mm`; $('lTo').textContent = `${fmt(t, 0)} mm`; $('lZo').textContent = `${fmt(z, 1)} mm`; $('lFo').textContent = `${fmt(F, 0)} kN`;
  const r = lapJoint({ grade, b, t, z, F });
  const Leach = r.Lreq / 2;
  const LeachUsed = Math.max(Leach, b); // aturan praktis: panjang tiap las ≥ jarak antar las
  const weldKN = (2 * LeachUsed * r.perMm) / 1000;
  const governs = weldKN >= r.plateKN ? 'pelat' : 'las';
  const capacity = Math.min(weldKN, r.plateKN);

  const svg = $('svgLap');
  svg.innerHTML = '';
  const g = el('g');
  svg.appendChild(g);
  const sc = Math.min(1.6, 250 / Math.max(LeachUsed, 1));
  const px0 = 120; const wpx = Math.max(24, b * 0.55); const cy = 80;
  const Lpx = LeachUsed * sc * 0.8;
  // pelat atas (ditarik) dan pelat bawah
  g.appendChild(el('rect', { x: 20, y: cy - wpx / 2, width: px0 - 20 + Lpx, height: wpx, ...PLATE }));
  g.appendChild(el('rect', { x: px0, y: cy - wpx / 2 - 6, width: Lpx + 90, height: wpx + 12, fill: 'none', stroke: 'var(--muted)', 'stroke-dasharray': '4 3' }));
  g.appendChild(el('line', { x1: px0, x2: px0 + Lpx, y1: cy - wpx / 2, y2: cy - wpx / 2, stroke: 'var(--accent)', 'stroke-width': 4 }));
  g.appendChild(el('line', { x1: px0, x2: px0 + Lpx, y1: cy + wpx / 2, y2: cy + wpx / 2, stroke: 'var(--accent)', 'stroke-width': 4 }));
  arrow(g, 70, cy, 22, cy, 'var(--text)', 3);
  g.appendChild(el('text', { x: 46, y: cy - 10, 'text-anchor': 'middle', 'font-weight': 700 }, `F = ${fmt(F, 0)} kN`));
  g.appendChild(el('text', { x: px0 + Lpx / 2, y: cy - wpx / 2 - 12, 'text-anchor': 'middle', fill: 'var(--accent)', 'font-weight': 700 }, `las memanjang ${fmt(LeachUsed, 0)} mm`));
  g.appendChild(el('text', { x: px0 + Lpx / 2, y: cy + wpx / 2 + 22, 'text-anchor': 'middle', fill: 'var(--accent)', 'font-weight': 700 }, `las memanjang ${fmt(LeachUsed, 0)} mm`));
  g.appendChild(el('text', { x: 20 + (px0 - 20 + Lpx) / 2 - 10, y: cy + 4, 'text-anchor': 'middle', class: 'muted' }, `pelat ${fmt(b, 0)} × ${fmt(t, 0)}`));

  $('lRes').innerHTML = [
    ['Kapasitas las per mm', fmt(r.perMm, 0), `N/mm (a = ${fmt(r.a, 2)} mm)`],
    ['Panjang las total yang perlu', fmt(r.Lreq, 0), 'mm untuk memikul F'],
    ['Tiap las memanjang (dua las)', fmt(Leach, 0), Leach < b ? `mm, dinaikkan ke ${fmt(b, 0)} (≥ b)` : 'mm'],
    ['Kapasitas dua las terpasang', fmt(weldKN, 0), 'kN'],
    ['Kuat leleh pelat', fmt(r.plateKN, 0), 'kN (b·t·fy)'],
  ].map(stat).join('');
  $('lMsg').innerHTML = F > capacity
    ? `<span style="color:var(--bad)"><b>Tidak cukup.</b> Beban ${fmt(F, 0)} kN melebihi kapasitas sambungan ${fmt(capacity, 0)} kN, yang ditentukan oleh <b>${governs}</b>. ${governs === 'las' ? 'Perbesar leg atau perpanjang las.' : 'Pelat terlalu kecil untuk beban ini: perbesar lebar atau tebal.'}</span>`
    : `<b style="color:var(--good)">Cukup.</b> Kapasitas sambungan ${fmt(capacity, 0)} kN (${fmt((F / capacity) * 100, 0)}% terpakai), ditentukan oleh <b>${governs}</b>.${governs === 'pelat' ? ' Las lebih kuat daripada pelat: sambungannya "berkekuatan penuh".' : ''}`;
  $('lSteps').innerHTML = [
    `<b>Throat dan kekuatan las.</b><span class="eq">a = z/√2 = ${fmt(r.a, 2)} mm,  fvw,d = ${fmt(r.fvwd, 1)} N/mm²</span>`,
    `<b>Kapasitas per mm panjang las.</b><span class="eq">Fw = fvw,d · a = ${fmt(r.fvwd, 1)} · ${fmt(r.a, 2)} = ${fmt(r.perMm, 0)} N/mm</span>`,
    `<b>Panjang las yang diperlukan.</b><span class="eq">Ltotal = F / Fw = ${fmt(F * 1000, 0)} / ${fmt(r.perMm, 0)} = ${fmt(r.Lreq, 0)} mm,  tiap las = ${fmt(Leach, 0)} mm</span>`,
    `<b>Aturan panjang minimum.</b> Tiap las memanjang tidak kurang dari lebar pelat: ${fmt(LeachUsed, 0)} mm.`,
    `<b>Kuat pelat.</b><span class="eq">Npl = b · t · fy = ${fmt(b, 0)} · ${fmt(t, 0)} · ${grade.slice(1)} = ${fmt(r.plateKN, 0)} kN</span>`,
  ].map((x) => `<li>${x}</li>`).join('');
}
['lGrade', 'lB', 'lT', 'lZ', 'lF'].forEach((id) => { $(id).addEventListener('input', renderLap); $(id).addEventListener('change', renderLap); });

/* ---------- 3. Braket eksentris ---------- */
function renderBracket() {
  const grade = $('bGrade').value;
  const P = +$('bP').value * 1000; const e = +$('bE').value; const l = +$('bL').value; const d = +$('bD').value; const z = +$('bZ').value;
  $('bPo').textContent = `${fmt(P / 1000, 0)} kN`; $('bEo').textContent = `${fmt(e, 0)} mm`; $('bLo').textContent = `${fmt(l, 0)} mm`;
  $('bDo').textContent = `${fmt(d, 0)} mm`; $('bZo').textContent = `${fmt(z, 1)} mm`;
  const grp = bracketGroup({ P, e, l, d });
  const fvwd = weldDesignStrength(grade);
  const aReq = requiredThroatFromForce(grp.fmax, grade);
  const zReq = aReq * Math.SQRT2;
  const a = z / Math.SQRT2;
  const cap = fvwd * a;
  const util = grp.fmax / cap;

  const svg = $('svgBr');
  svg.innerHTML = '';
  const g = el('g');
  svg.appendChild(g);
  const sc = Math.min(260 / (e + d / 2 + 60), 190 / (l + 20), 1.4);
  const cx = 90; const cy = 150;
  const X = (x) => cx + x * sc; const Y = (y) => cy - y * sc;
  // pelat penyambung di antara dua las
  g.appendChild(el('rect', { x: X(-d / 2), y: Y(l / 2), width: Math.max(d * sc, 1), height: l * sc, ...PLATE }));
  // dua las vertikal
  for (const x of [-d / 2, d / 2]) g.appendChild(el('line', { x1: X(x), x2: X(x), y1: Y(l / 2), y2: Y(-l / 2), stroke: 'var(--accent)', 'stroke-width': 5 }));
  // titik berat
  g.appendChild(el('circle', { cx: X(0), cy: Y(0), r: 4, fill: 'var(--text)' }));
  g.appendChild(el('text', { x: X(0), y: Y(0) - 9, 'text-anchor': 'middle', class: 'muted' }, 'titik berat'));
  // beban dan dimensi eksentrisitas di bawah kelompok las
  const lx = X(e);
  const dimY = Y(-l / 2) + 28;
  arrow(g, lx, Y(l / 2) - 36, lx, Y(0) + 2, 'var(--text)', 3.5);
  g.appendChild(el('text', { x: lx + 8, y: Y(l / 2) - 22, 'font-weight': 700 }, `P = ${fmt(P / 1000, 0)} kN`));
  if (e > 0) {
    g.appendChild(el('line', { x1: X(0), y1: Y(0) + 6, x2: X(0), y2: dimY + 4, stroke: 'var(--muted)', 'stroke-dasharray': '3 3' }));
    g.appendChild(el('line', { x1: lx, y1: Y(0) + 2, x2: lx, y2: dimY + 4, stroke: 'var(--muted)', 'stroke-dasharray': '3 3' }));
    g.appendChild(el('line', { x1: X(0), y1: dimY, x2: lx, y2: dimY, stroke: 'var(--text)', 'stroke-width': 1.2 }));
    g.appendChild(el('text', { x: (X(0) + lx) / 2, y: dimY + 15, 'text-anchor': 'middle', class: 'muted' }, `e = ${fmt(e, 0)} mm`));
  }
  // gaya las di empat sudut
  const kf = 70 / Math.max(grp.fmax, 1e-9);
  for (const [x, y] of [[d / 2, l / 2], [d / 2, -l / 2], [-d / 2, l / 2], [-d / 2, -l / 2]]) {
    const f = grp.at(x, y);
    const crit = x > 0 && y > 0;
    arrow(g, X(x), Y(y), X(x) + f.fx * kf, Y(y) - f.fy * kf, crit ? 'var(--bad)' : 'var(--blue)', crit ? 3 : 2);
  }
  g.appendChild(el('text', { x: 430, y: 18, 'text-anchor': 'end', fill: 'var(--bad)', 'font-weight': 700 }, `sudut kritis: ${fmt(grp.fmax, 0)} N/mm`));

  $('bRes').innerHTML = [
    ['Momen puntir M = P·e', fmt(grp.M / 1e6, 2), 'kN·m'],
    ['Geser langsung P/(2l)', fmt(grp.direct, 0), 'N/mm'],
    ['Gaya las maksimum fmaks', fmt(grp.fmax, 0), 'N/mm (sudut kritis)'],
    ['Throat perlu per las', fmt(aReq, 2), `mm, leg z ≥ ${fmt(zReq, 2)} mm`],
    [`Kapasitas leg ${fmt(z, 1)} mm`, fmt(cap, 0), 'N/mm'],
  ].map(stat).join('');
  $('bBar').style.width = `${Math.min(util, 1.2) / 1.2 * 100}%`;
  $('bBar').style.background = util <= 0.8 ? 'var(--good)' : util <= 1 ? 'var(--warn)' : 'var(--bad)';
  $('bMsg').innerHTML = util <= 1
    ? `Leg ${fmt(z, 1)} mm cukup: pemanfaatan <b style="color:var(--good)">${fmt(util * 100, 0)}%</b>.`
    : `<span style="color:var(--bad)">Leg ${fmt(z, 1)} mm tidak cukup (${fmt(util * 100, 0)}%).</span> Perlu leg minimal ${fmt(zReq, 2)} mm, atau perpanjang las, jauhkan las satu sama lain, atau kurangi eksentrisitas.`;
  const k = (P * e) / grp.J;
  $('bSteps').innerHTML = [
    `<b>Momen inersia polar kelompok las</b> (las dianggap garis, dua las vertikal).<span class="eq">J = l³/6 + l·d²/2 = ${fmt(l, 0)}³/6 + ${fmt(l, 0)}·${fmt(d, 0)}²/2 = ${fmt(grp.J, 0)} mm³</span>`,
    `<b>Geser langsung</b> dibagi rata pada dua las.<span class="eq">f_langsung = P / (2·l) = ${fmt(P, 0)} / (2·${fmt(l, 0)}) = ${fmt(grp.direct, 1)} N/mm</span>`,
    `<b>Torsi</b> M = P·e membuat gaya las tegak lurus jari-jari dari titik berat.<span class="eq">f_torsi di sudut = M·r / J,  komponen: fx = M·(l/2)/J = ${fmt(k * l / 2, 1)},  fy = M·(d/2)/J = ${fmt(k * d / 2, 1)} N/mm</span>`,
    `<b>Jumlahkan secara vektor di sudut sisi beban.</b><span class="eq">fmaks = √(fx² + (f_langsung + fy)²) = √(${fmt(k * l / 2, 1)}² + (${fmt(grp.direct, 1)} + ${fmt(k * d / 2, 1)})²) = ${fmt(grp.fmax, 1)} N/mm</span>`,
    `<b>Throat yang diperlukan.</b><span class="eq">a = fmaks / fvw,d = ${fmt(grp.fmax, 1)} / ${fmt(fvwd, 1)} = ${fmt(aReq, 2)} mm,  z = a·√2 = ${fmt(zReq, 2)} mm</span>`,
  ].map((x) => `<li>${x}</li>`).join('');
}
['bGrade', 'bP', 'bE', 'bL', 'bD', 'bZ'].forEach((id) => { $(id).addEventListener('input', renderBracket); $(id).addEventListener('change', renderBracket); });

renderDir(); renderLap(); renderBracket();

mountQuiz($('quiz'), [
  {
    q: 'Menurut metode arah EN 1993-1-8, las sudut yang ditarik melintang dibanding yang ditarik memanjang (baja dan ukuran sama)...',
    options: ['Sama kuat', 'Lebih kuat sekitar 22%', 'Lebih lemah'],
    answer: 1,
    why: 'Pada las melintang, sebagian tegangan di throat berupa tegangan normal yang lebih ringan bagi bahan. Rasionya √(3/2) ≈ 1,22. Metode sederhana mengabaikan selisih ini dan memakai satu nilai untuk semua arah.',
  },
  {
    q: 'Kapan metode sederhana dan metode arah memberi hasil yang sama?',
    options: ['Pada las melintang (φ = 90°)', 'Pada las memanjang (φ = 0°)', 'Tidak pernah'],
    answer: 1,
    why: 'Pada gaya sepanjang las hanya ada τ∥, dan syarat gabungan menjadi √3·τ∥ ≤ fu/(βw·γM2), persis sama dengan fvw,d metode sederhana.',
  },
  {
    q: 'Dua las vertikal pada braket menahan beban P di jarak e dari titik berat. Las yang paling terbebani adalah...',
    options: ['Semua las sama', 'Las di sudut sisi beban, jauh dari titik berat', 'Las di sudut sisi seberang'],
    answer: 1,
    why: 'Di sudut sisi beban geser langsung dan gaya torsi searah sehingga saling menjumlah. Di sudut seberang torsi justru mengurangi geser langsung.',
  },
  {
    q: 'Beban braket diletakkan dua kali lebih jauh dari las (e dua kali). Gaya las pada sudut kritis menjadi...',
    options: ['Tepat dua kali', 'Kurang dari dua kali tetapi bertambah banyak, karena geser langsung tidak ikut membesar', 'Tetap'],
    answer: 1,
    why: 'Hanya komponen torsi yang sebanding dengan e. Geser langsung P/(2l) tetap. Karena itu gaya total naik kurang dari dua kali. Coba dengan slider.',
  },
  {
    q: 'Pada sambungan tumpang pelat tarik, panjang las yang diperlukan dihitung dari...',
    options: ['F dibagi kapasitas las per mm', 'Tebal pelat saja', 'Berat pelat'],
    answer: 0,
    why: 'Ltotal = F / (fvw,d · a). Setelah itu dicek juga apakah pelatnya sendiri cukup kuat dan apakah panjang tiap las memenuhi aturan minimum.',
  },
  {
    q: 'Sambungan memenuhi syarat statis. Apakah pasti aman bila beban berulang jutaan kali?',
    options: ['Ya, kuat statis cukup', 'Tidak, perlu pemeriksaan fatigue terpisah', 'Ya, bila las lebih besar'],
    answer: 1,
    why: 'Beban berulang menimbulkan retak lelah pada tegangan jauh di bawah kekuatan statis, biasanya dari ujung las atau akar. Fatigue diperiksa dengan kelas detail dan kurva S-N, bukan dengan kapasitas statis.',
  },
]);
