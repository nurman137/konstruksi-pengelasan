import { generateRangkuman, judgeAnswer } from './rangkuman.js';
import { normalizeNim } from './tugas.js';
import { $, fmt } from './ui.js';

const parse = (v) => parseFloat(String(v ?? '').replace(',', '.'));
const safe = {
  get(k) { try { return localStorage.getItem(k); } catch (_) { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch (_) { /* abaikan */ } },
};

const SHEETS = {
  uts: [
    ['Pekan 1–2 · Satuan, gaya, momen', ['F [N] = m [kg] · 9,80665', '1 MPa = 1 N/mm²', 'M = F · d (momen = gaya × lengan)'], 'satuan.html'],
    ['Pekan 3 · Balok', ['Beban titik di tengah: R = P/2, M maks = P·L/4', 'Beban merata: R = w·L/2, M maks = w·L²/8'], 'balok.html'],
    ['Pekan 3–5 · Tegangan', ['σ = F/A', 'Persegi panjang: W = b·h²/6, I = b·h³/12, σ lentur = M/W', 'τ = V·Q/(I·t), von Mises (σ, τ) = √(σ² + 3τ²)'], 'tegangan.html'],
    ['Pekan 4 · Kurva σ-ε', ['E = σ/ε di daerah elastis', 'FEM statis linear tidak mengenal luluh: bandingkan dengan Re atau Rp0,2'], 'kurva.html'],
    ['Pekan 5–6 · Konsentrasi tegangan, mesh', ['σmaks = Kt · σnominal', 'Kt pelat berlubang (Peterson): 3,00 − 3,14r + 3,667r² − 1,527r³, r = d/W, penampang bersih', 'Singularitas: nilai naik terus saat mesh dihaluskan'], 'tugas-p2.html'],
    ['Pekan 6 · Sambungan dan simbol las', ['Tipe sambungan: tumpul, T, silang, sudut, tumpang, tepi', 'Simbol ISO 2553: sisi panah dan sisi lain; a atau z; n × l (e)'], 'sambungan.html'],
    ['Pekan 7 · Las sudut', ['Throat a = z/√2 (sama kaki)', 'fvw,d = fu/(√3·βw·γM2)', 'Kapasitas = fvw,d · a · l'], 'las-sudut.html'],
  ],
  uas: [
    ['Pekan 8–9 · Kekuatan las', ['Las melintang sekitar √1,5 ≈ 1,22 kali memanjang (metode arah)', 'Braket eksentris: J = l³/6 + l·d²/2, f torsi = P·e·r/J, jumlahkan sebagai vektor'], 'kekuatan-las.html'],
    ['Pekan 10–11 · Fatigue', ['Δσ = σmaks − σmin (las apa adanya: Δσ penuh)', 'N = 2·10⁶ · (FAT/Δσ)³', 'Miner: D = Σ nᵢ/Nᵢ, gagal pada D = 1', 'Kelas naik k: umur × 10^(3k/20)'], 'fatigue.html'],
    ['Pekan 10–11 · Fatigue pelat berlubang', ['σa,lokal = Kt·σnet,a', 'N = 1000·(σa/S1000)^(1/b), b = log₁₀(S1e6/S1000)/3'], 'tugas-p5.html'],
    ['Pekan 12 · Fraktur', ['K = Y·σ·√(π·a)', 'a_c = (1/π)·(Kmat/(Y·σ))²', 'Charpy: energi turun saat suhu turun; pilih kualitas baja menurut suhu desain'], 'fraktur.html'],
    ['Pekan 13 · Bejana tekan', ['σ keliling = P·r/t, σ memanjang = P·r/2t', 't = P·R/(S·E − 0,6·P)', 'E = 1,0 / 0,85 / 0,70 menurut radiografi penuh / sebagian / tanpa'], 'bejana.html'],
    ['Pekan 14 · Tegangan sisa', ['σt·b = σc·(W − b)', 'ΔT luluh = σy/(E·α)', 'Q = k·U·I/(v·1000) kJ/mm'], 'tegangan-sisa.html'],
  ],
};

let set = 'uts';
let task = null; let answers = {};
let storeKey = '';

function renderSheet() {
  $('sheet').innerHTML = `<div class="card"><h2 style="margin-top:0">Lembar rumus ${set.toUpperCase()}</h2>
    <div class="tablewrap"><table class="map"><thead><tr><th>Topik</th><th>Rumus dan fakta inti</th></tr></thead><tbody>${SHEETS[set].map(([t, rows, href]) => `<tr><td><a href="${href}">${t}</a></td><td>${rows.map((r) => `<div>${r}</div>`).join('')}</td></tr>`).join('')}</tbody></table></div></div>`;
}

function score() {
  if (!task) return;
  let ok = 0; let filled = 0;
  task.items.forEach((it, i) => {
    const v = parse(answers[i]);
    if (Number.isFinite(v)) { filled++; if (judgeAnswer(v, it.key, it.tol).status === 'ok') ok++; }
  });
  $('score').innerHTML = `<b>${ok} dari ${task.items.length} benar</b> (${filled} terisi).`;
}

function renderItems() {
  $('items').innerHTML = task.items.map((it, i) => `
    <div class="item-q" style="margin:18px 0;padding-bottom:14px;border-bottom:1px solid var(--line)">
      <div class="tag">Soal ${i + 1} · ${it.topik} · pekan ${it.pekan}</div>
      <p>${it.text}</p>
      <div class="ctl"><label for="a${i}">Jawabanmu <output>${it.unit}</output></label>
        <input id="a${i}" data-i="${i}" type="text" inputmode="decimal" autocomplete="off" placeholder="angka"></div>
      <div id="r${i}" role="status"></div>
      <details><summary>Pembahasan</summary><ol class="steps">${it.steps.map((s) => `<li>${s}</li>`).join('')}</ol><p class="note">Kunci: <b>${fmt(it.key, it.key < 10 ? 3 : 1)} ${it.unit}</b> (toleransi ${it.tol}%).</p></details>
    </div>`).join('');
  document.querySelectorAll('#items input').forEach((inp) => {
    const i = inp.dataset.i;
    if (answers[i] !== undefined) inp.value = answers[i];
    const check = () => {
      const it = task.items[i]; const v = parse(inp.value);
      const j = judgeAnswer(v, it.key, it.tol);
      $(`r${i}`).innerHTML = j.status === 'kosong' ? '' : j.status === 'ok' ? '<span class="badge ok">✓ benar</span>' : `<span class="badge ${j.status}">${j.status === 'salah' ? '✗' : '!'} ${fmt(j.diff, 1)}%</span> ${j.msg || ''}`;
    };
    check();
    inp.addEventListener('input', () => { answers[i] = inp.value; safe.set(storeKey, JSON.stringify(answers)); check(); score(); });
  });
  score();
}

function show() {
  renderSheet();
  document.querySelectorAll('[data-set]').forEach((b) => {
    const on = b.dataset.set === set;
    b.setAttribute('aria-pressed', String(on)); b.className = on ? 'btn' : 'btn ghost';
  });
  const nim = normalizeNim($('nim').value);
  if (nim.length < 4) { $('practice').hidden = true; task = null; return; }
  if (task && task.nim === nim && task.set === set && !$('practice').hidden) return;
  safe.set('dkp:nim', nim);
  task = generateRangkuman(nim, set);
  storeKey = `dkp:rk-${set}:${nim}`;
  try { answers = JSON.parse(safe.get(storeKey) || '{}'); } catch (_) { answers = {}; }
  $('practice').hidden = false; $('setName').textContent = set.toUpperCase();
  renderItems();
}

$('nim').addEventListener('input', show);
$('nim').addEventListener('change', show);
document.querySelectorAll('[data-set]').forEach((b) => b.addEventListener('click', () => { set = b.dataset.set; show(); }));
$('nim').value = safe.get('dkp:nim') || '';
show();
