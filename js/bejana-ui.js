import { hoopStress, longStress, asmeCylinder, designVessel, mawpWithPlate, en13445Cylinder, E_JOINT } from './bejana.js';
import { $, fmt, mountQuiz } from './ui.js';

const NS = 'http://www.w3.org/2000/svg';
const el = (name, attrs = {}, text) => {
  const e = document.createElementNS(NS, name);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  if (text !== undefined) e.textContent = text;
  return e;
};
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

/* ---------- 1. Tegangan membran ---------- */
function renderMem() {
  const P = +$('mP').value; const D = +$('mD').value; const t = +$('mT').value;
  $('mPo').textContent = `${fmt(P, 1)} MPa`; $('mDo').textContent = `${fmt(D, 0)} mm`; $('mTo').textContent = `${fmt(t, 0)} mm`;
  const r = D / 2;
  const sh = hoopStress(P, r, t); const sl = longStress(P, r, t);
  const thin = t < r / 10;
  const svg = $('svgMem');
  svg.innerHTML = '';
  const g = el('g');
  svg.appendChild(g);
  // tampak ujung: cincin dinding, tekanan ke luar, dan tegangan keliling
  const cx = 110; const cy = 110; const R0 = 70; const th = Math.max(5, Math.min(22, (t / r) * R0 * 4));
  g.appendChild(el('circle', { cx, cy, r: R0, fill: 'none', stroke: 'var(--muted)', 'stroke-width': th, opacity: 0.45 }));
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * 2 * Math.PI;
    arrow(g, cx + 6 * Math.cos(a), cy + 6 * Math.sin(a), cx + (R0 - th / 2 - 8) * Math.cos(a), cy + (R0 - th / 2 - 8) * Math.sin(a), 'var(--blue)', 1.6);
  }
  g.appendChild(el('text', { x: cx, y: cy + 4, 'text-anchor': 'middle', fill: 'var(--blue)', 'font-weight': 700 }, `P = ${fmt(P, 1)}`));
  g.appendChild(el('text', { x: cx, y: 16, 'text-anchor': 'middle', 'font-weight': 700 }, 'tampak ujung'));
  // elemen kecil di dinding: σθ tegak (sepanjang keliling), σL mendatar (sepanjang sumbu)
  const ex = 300; const ey = 110;
  g.appendChild(el('text', { x: ex, y: 16, 'text-anchor': 'middle', 'font-weight': 700 }, 'elemen pada dinding'));
  g.appendChild(el('rect', { x: ex - 26, y: ey - 26, width: 52, height: 52, fill: 'var(--muted)', opacity: 0.25, stroke: 'var(--muted)' }));
  const kS = 45 / Math.max(sh, 1e-9);
  const lh = sh * kS; const ll = sl * kS;
  arrow(g, ex, ey - 26, ex, ey - 26 - lh * 0.8, 'var(--accent)', 3); arrow(g, ex, ey + 26, ex, ey + 26 + lh * 0.8, 'var(--accent)', 3);
  arrow(g, ex + 26, ey, ex + 26 + ll * 0.8, ey, 'var(--good)', 3); arrow(g, ex - 26, ey, ex - 26 - ll * 0.8, ey, 'var(--good)', 3);
  g.appendChild(el('text', { x: ex + 8, y: ey - 26 - lh * 0.8 - 6, fill: 'var(--accent)', 'font-weight': 700 }, `σθ = ${fmt(sh, 0)}`));
  g.appendChild(el('text', { x: ex + 26 + ll * 0.8 + 6, y: ey + 4, fill: 'var(--good)', 'font-weight': 700 }, `σL = ${fmt(sl, 0)}`));
  g.appendChild(el('text', { x: ex, y: 212, 'text-anchor': 'middle', class: 'muted' }, 'σθ = 2·σL (MPa)'));
  $('mRes').innerHTML = [
    ['Tegangan keliling σθ = P·r/t', fmt(sh, 1), 'MPa'],
    ['Tegangan memanjang σL = P·r/2t', fmt(sl, 1), 'MPa'],
    ['Rasio σθ / σL', fmt(sh / sl, 2), 'selalu 2 pada silinder tipis'],
    ['t / r', fmt(t / r, 3), thin ? 'tipis (rumus berlaku)' : 'terlalu tebal untuk rumus tipis'],
  ].map(stat).join('');
  $('mSteps').innerHTML = [
    `<b>Keseimbangan gaya pada setengah silinder.</b> Gaya tekanan di bidang belahan melintang diimbangi gaya pada dua potongan dinding: <span class="eq">P · Di · L = 2 · σθ · t · L  →  σθ = P·Di/(2t) = P·r/t = ${fmt(P, 1)}·${fmt(r, 0)}/${fmt(t, 0)} = ${fmt(sh, 1)} MPa</span>`,
    `<b>Keseimbangan gaya pada potongan melintang.</b> Gaya tekanan pada tutup diimbangi dinding berbentuk cincin: <span class="eq">P · π·r² = σL · 2π·r·t  →  σL = P·r/(2t) = ${fmt(sl, 1)} MPa</span>`,
    `<b>Akibatnya</b> tegangan keliling dua kali tegangan memanjang, sehingga ketebalan dinding ditentukan terutama oleh tegangan keliling.`,
  ].map((x) => `<li>${x}</li>`).join('');
}
['mP', 'mD', 'mT'].forEach((id) => $(id).addEventListener('input', renderMem));

/* ---------- 2 sampai 4. Perhitungan ---------- */
$('dE').innerHTML = Object.entries(E_JOINT).map(([k, v]) => `<option value="${k}">E = ${fmt(v.E, 2)}: ${v.nama}</option>`).join('');
$('dE').value = 'sebagian';

function renderDesign() {
  const P = +$('dP').value; const Di = +$('dD').value; const S = +$('dS').value; const c = +$('dC').value;
  const eKey = $('dE').value; const E = E_JOINT[eKey].E;
  $('dPo').textContent = `${fmt(P, 1)} MPa`; $('dDo').textContent = `${fmt(Di, 0)} mm`; $('dSo').textContent = `${fmt(S, 0)} MPa`; $('dCo').textContent = `${fmt(c, 1)} mm`;
  const d = designVessel({ P, Di, S, E, c });
  const warn = [];
  if (S * E - 0.6 * P <= 0 || 2 * S * E - 0.2 * P <= 0) warn.push('Tekanan terlalu besar untuk S dan E ini: rumus tidak menghasilkan tebal.');
  else if (!d.cyl.valid) warn.push('Di luar batas rumus dinding tipis (P lebih dari 0,385·S·E, atau t lebih dari separuh jari-jari). Gunakan rumus dinding tebal menurut kode.');
  $('dWarn').innerHTML = warn.map((w) => `<div class="alert">${w}</div>`).join('');
  if (warn.length && !d.cyl.valid && (S * E - 0.6 * P <= 0)) { $('dRes').innerHTML = ''; $('dSteps').innerHTML = ''; $('enRes').innerHTML = ''; $('eCmp').innerHTML = ''; return; }
  const plate = d.shellPlate;
  const mawp = plate ? mawpWithPlate({ t: plate, Di, S, E, c }) : null;
  $('dRes').innerHTML = [
    ['Tebal silinder yang dihitung', fmt(d.cyl.t, 2), `mm (menentukan: tegangan ${d.cyl.governs})`],
    ['Tebal nominal silinder + korosi', fmt(d.shellNominal, 2), plate ? `mm, pelat dipilih ${plate} mm` : 'mm, melebihi daftar pelat'],
    ['Tutup elips 2:1, tebal nominal', fmt(d.ellNominal, 2), d.ellPlate ? `mm, pelat dipilih ${d.ellPlate} mm` : 'mm'],
    ['Tutup setengah bola, tebal nominal', fmt(d.hemNominal, 2), 'mm (sekitar separuh silinder)'],
    ['Tekanan kerja maksimum, pelat terpilih', mawp ? fmt(mawp, 2) : '–', 'MPa (≥ tekanan desain)'],
  ].map(stat).join('');
  const Rc = d.R;
  $('dSteps').innerHTML = [
    `<b>Jari-jari kondisi berkorosi</b> (korosi memakan dinding dari dalam).<span class="eq">R = Di/2 + c = ${fmt(Di, 0)}/2 + ${fmt(c, 1)} = ${fmt(Rc, 1)} mm</span>`,
    `<b>Tegangan keliling.</b><span class="eq">t = P·R / (S·E − 0,6·P) = ${fmt(P, 1)}·${fmt(Rc, 1)} / (${fmt(S, 0)}·${fmt(E, 2)} − 0,6·${fmt(P, 1)}) = ${fmt(d.cyl.tCirc, 3)} mm</span>`,
    `<b>Tegangan memanjang.</b><span class="eq">t = P·R / (2·S·E + 0,4·P) = ${fmt(d.cyl.tLong, 3)} mm</span> Yang lebih besar menentukan: ${fmt(d.cyl.t, 3)} mm.`,
    `<b>Tutup elips 2:1</b> (D = Di + 2c).<span class="eq">t = P·D / (2·S·E − 0,2·P) = ${fmt(d.ell, 3)} mm</span> Hampir sama dengan silinder.`,
    `<b>Tebal nominal</b> = tebal hitung + korosi = ${fmt(d.cyl.t, 2)} + ${fmt(c, 1)} = ${fmt(d.shellNominal, 2)} mm, lalu dibulatkan ke pelat yang tersedia${plate ? ` (${plate} mm)` : ''}.`,
    plate ? `<b>Tekanan kerja maksimum</b> dengan pelat itu.<span class="eq">P = S·E·(t − c) / (R + 0,6·(t − c)) = ${fmt(mawp, 3)} MPa</span>` : '',
  ].filter(Boolean).map((x) => `<li>${x}</li>`).join('');

  // perbandingan efisiensi sambungan
  const rows = Object.values(E_JOINT).map((j) => {
    const dj = designVessel({ P, Di, S, E: j.E, c });
    return { nama: j.nama, E: j.E, t: dj.cyl.t, nom: dj.shellNominal, plate: dj.shellPlate };
  });
  const base = rows[0];
  $('eCmp').innerHTML = `<table class="map"><thead><tr><th>Pemeriksaan las</th><th>E</th><th>t hitung (mm)</th><th>t nominal + korosi (mm)</th><th>Pelat</th><th>Bobot dinding relatif</th></tr></thead><tbody>${rows.map((r) => `<tr${r.E === E ? ' style="font-weight:700"' : ''}><td>${r.nama}</td><td>${fmt(r.E, 2)}</td><td>${fmt(r.t, 2)}</td><td>${fmt(r.nom, 2)}</td><td>${r.plate ?? '–'}</td><td>${fmt((r.nom / base.nom) * 100, 0)}%</td></tr>`).join('')}</tbody></table>`;

  // EN 13445-3
  const e = en13445Cylinder(P, Di + 2 * c, S, E);
  const a = asmeCylinder(P, Di / 2 + c, S, E).tCirc;
  $('enRes').innerHTML = [
    ['EN 13445-3: e = p·Di / (2·f·z − p)', fmt(e, 3), 'mm, dengan f = S dan z = E'],
    ['ASME: t = P·R / (S·E − 0,6·P)', fmt(a, 3), 'mm'],
    ['Selisih EN lawan ASME', `${fmt(((e - a) / a) * 100, 1)}%`, 'kecil untuk dinding tipis'],
  ].map(stat).join('');
}
['dP', 'dD', 'dS', 'dE', 'dC'].forEach((id) => { $(id).addEventListener('input', renderDesign); $(id).addEventListener('change', renderDesign); });

renderMem(); renderDesign();

mountQuiz($('quiz'), [
  {
    q: 'Pada silinder bertekanan, tegangan keliling dibanding tegangan memanjang adalah...',
    options: ['Sama', 'Dua kali', 'Setengah'],
    answer: 1,
    why: 'σθ = P·r/t dan σL = P·r/(2t). Karena itu tebal dinding ditentukan oleh tegangan keliling, dan las memanjang memikul beban dua kali las keliling.',
  },
  {
    q: 'Bejana yang sama dirancang dengan radiografi penuh (E = 1,0) lawan tanpa radiografi (E = 0,70). Dinding bejana tanpa radiografi menjadi...',
    options: ['Sama tebal', 'Sekitar 1,4 kali lebih tebal', 'Sekitar 2 kali lebih tebal'],
    answer: 1,
    why: 'Pada contoh P = 1,6 MPa, Di = 1000 mm, S = 138 MPa, tebal hitung naik dari 5,84 menjadi 8,36 mm, sekitar 1,43 kali. Pemeriksaan las lebih teliti "membeli" dinding yang lebih tipis.',
  },
  {
    q: 'Tutup elips 2:1 dengan diameter dan tekanan sama dibanding silindernya memerlukan tebal...',
    options: ['Hampir sama', 'Sekitar separuh', 'Dua kali'],
    answer: 0,
    why: 'Tutup elips 2:1 menurut rumus ASME memerlukan tebal hampir sama dengan silinder. Tutup setengah bola sekitar separuhnya, tetapi lebih mahal dibuat.',
  },
  {
    q: 'Mengapa kelonggaran korosi ditambahkan ke tebal hitung?',
    options: ['Agar bejana lebih berat', 'Karena korosi mengurangi dinding selama umur layan, sedangkan kekuatannya harus tetap terjamin pada kondisi akhir', 'Karena las memerlukannya'],
    answer: 1,
    why: 'Tebal hitung dihitung pada kondisi berkorosi (jari-jari bertambah c), lalu c ditambahkan lagi sebagai tebal nominal supaya sisa dinding di akhir umur tetap memenuhi tebal hitung.',
  },
  {
    q: 'Tekanan desain dinaikkan dua kali (bahan dan geometri sama, dinding tipis). Tebal dinding yang diperlukan menjadi sekitar...',
    options: ['Sama', 'Dua kali', 'Empat kali'],
    answer: 1,
    why: 'Untuk dinding tipis t ≈ P·R/(S·E), jadi tebal sebanding dengan tekanan. (Dengan koreksi 0,6·P pada penyebut, kenaikannya sedikit lebih dari dua kali.)',
  },
  {
    q: 'Dari dua sambungan las pada silinder bertekanan, las yang memikul tegangan lebih besar adalah...',
    options: ['Las keliling (menyatukan dua ruas silinder)', 'Las memanjang (sejajar sumbu silinder)', 'Keduanya sama'],
    answer: 1,
    why: 'Las memanjang memikul tegangan keliling σθ, yang dua kali σL yang dipikul las keliling. Itu sebabnya las memanjang paling kritis.',
  },
]);
