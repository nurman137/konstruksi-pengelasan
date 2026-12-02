import { generateP7, judgeP7 } from './tugas7.js';
import { normalizeNim } from './tugas.js';
import { missingItems, parseNum, wordCount } from './laporan.js';
import { $, fmt } from './ui.js';
import { ICON } from './p2-bersama.js';

const nimInput = $('nim');
let task = null; let fields = {}; let storeKey = ''; let imported = false;
const safe = {
  get(k) { try { return localStorage.getItem(k); } catch (_) { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch (_) { /* abaikan */ } },
};
const sci = (x) => (x >= 1e4 || x < 1e-2 ? x.toExponential(2).replace('.', ',') : fmt(x, 2));
const inp = (name, label, opts = {}) => `<div class="ctl"><label for="f_${name}">${label}</label>
  <input id="f_${name}" data-f="${name}" type="${opts.type || 'text'}" autocomplete="off"></div>`;
const area = (name, label, hint, minWords) => `<div class="ctl wide"><label for="f_${name}">${label}</label>
  ${hint ? `<small>${hint}</small>` : ''}
  <textarea id="f_${name}" data-f="${name}" rows="4"></textarea>
  ${minWords ? `<small class="wc noprint" data-wc="${name}" data-min="${minWords}"></small>` : ''}</div>`;
const num = (name, label, unit) => `<div class="ctl"><label for="f_${name}">${label} ${unit ? `<output>${unit}</output>` : ''}</label>
  <input id="f_${name}" data-f="${name}" type="text" inputmode="decimal" autocomplete="off" placeholder="angka"></div>`;
const sel = (name, label) => `<div class="ctl"><label for="f_${name}">${label}</label>
  <select id="f_${name}" data-f="${name}"><option value="">Pilih…</option><option value="ya">Memenuhi</option><option value="tidak">Tidak memenuhi</option></select></div>`;

function build(t) {
  const row = (k, v, u) => `<tr><td>${k}</td><td>${v}</td><td>${u}</td></tr>`;
  $('secIdent').innerHTML = `
    <h2 style="margin-top:0">Identitas</h2>
    <div class="controls">${inp('nama', 'Nama lengkap')}${inp('kelas', 'Kelas')}${inp('tanggal', 'Tanggal', { type: 'date' })}${inp('asisten', 'Dosen atau asisten')}</div>
    <p>NIM: <b>${t.nim}</b></p>`;
  $('secData').innerHTML = `
    <h2 style="margin-top:0">1. Ringkasan proyek dan data</h2>
    ${area('ringkas', 'Ringkasan eksekutif (3 sampai 5 kalimat)', 'Tulis tebal pelat yang kamu pilih, umur fatigue, apakah cacat aman, dan rekomendasimu secara singkat. Isi terakhir setelah semua bagian selesai.', 30)}
    <div class="tablewrap"><table class="map"><thead><tr><th>Data</th><th>Nilai</th><th>Satuan</th></tr></thead><tbody>
      ${row('Tekanan desain P', fmt(t.P, 1), 'MPa')}${row('Diameter dalam Di', fmt(t.Di, 0), 'mm')}${row('Tegangan izin S', fmt(t.S, 0), 'MPa')}${row('Efisiensi sambungan E', fmt(t.E, 2), '')}
      ${row('Kelonggaran korosi c', fmt(t.c, 1), 'mm')}${row('Cacat terbesar lolos pemeriksaan a', fmt(t.a, 0), 'mm')}${row('Ketangguhan Kmat', fmt(t.Kmat, 0), 'MPa√m')}
      ${row('Siklus tekanan 0 → P', fmt(t.nDay, 0), 'per hari')}${row('Umur rancangan', fmt(t.lifeReq, 0), 'tahun')}
    </tbody></table></div>
    <p class="note">Asumsi: Y = 1,12 (retak tepi), σy = 355 MPa, kelas FAT 90 (contoh) untuk las memanjang apa adanya, dan tegangan sisa tarik setinggi luluh ditambahkan pada σ untuk menghitung K.</p>`;
  $('secHand').innerHTML = `
    <h2 style="margin-top:0">2. Hitungan</h2>
    ${area('hand', 'Langkah hitung', 'Tulis tiap langkah dengan satuan: tebal hitung dan pelat standar, tegangan membran σ, N dan umur dalam tahun, K dan a_c tanpa dan dengan tegangan sisa.', 40)}
    <div class="grid two">${num('hT', 'Tebal hitung t', 'mm')}${num('hP', 'Pelat standar terpilih', 'mm')}${num('hS', 'Tegangan membran σ', 'MPa')}
      ${num('hN', 'Umur N', 'siklus')}${num('hY', 'Umur', 'tahun')}${num('hK', 'K pada cacat a', 'MPa√m')}${num('hA', 'a_c tanpa tegangan sisa', 'mm')}
      ${num('hKr', 'K dengan σ + σy', 'MPa√m')}${num('hAr', 'a_c dengan σ + σy', 'mm')}</div>
    <div class="tablewrap" id="outHand"></div>`;
  $('secResult').innerHTML = `
    <h2 style="margin-top:0">3. Keputusan dan alternatif pemeriksaan</h2>
    <div class="grid two">${sel('dF', `Umur fatigue memenuhi ${t.lifeReq} tahun?`)}${sel('dR', `Cacat ${fmt(t.a, 0)} mm aman dengan tegangan sisa?`)}</div>
    <div class="tablewrap" id="outDec"></div>
    ${t.E < 1 ? `<div class="grid two">${num('aP', 'Pelat dengan E = 1,0', 'mm')}${num('aS', 'Penghematan tebal', '%')}</div>` : '<p class="note">E soalmu sudah 1,0.</p>'}
    <div class="tablewrap" id="outAlt"></div>
    ${area('alt', 'Ulasan pilihan E', 'Bandingkan E soalmu dengan E = 1,0 dari sisi tebal, bobot, biaya pemeriksaan, dan tegangan membran. Mana yang kamu rekomendasikan dan mengapa?', 40)}`;
  $('secSetup').innerHTML = `
    <h2 style="margin-top:0">4. Evaluasi risiko</h2>
    ${area('rs-f', 'Fatigue', 'Apakah umur memenuhi? Jika tidak, tiga cara memperpanjang umur (kurangi Δσ, perbaiki detail las, kurangi siklus) dan apa yang dikorbankan masing-masing.', 40)}
    ${area('rs-r', 'Patah getas', 'Apakah cacat aman? Bandingkan hasil dengan dan tanpa tegangan sisa. Jelaskan peran PWHT dan pemilihan baja yang lebih tangguh (Kmat lebih tinggi, kualitas Charpy suhu rendah).', 40)}`;
  $('secAnalysis').innerHTML = `
    <h2 style="margin-top:0">5. Rekomendasi dan batasan</h2>
    ${area('rek', 'Rekomendasi desain', 'Tebal pelat, tingkat pemeriksaan las (E), perlakuan pasca las, dan pemeriksaan berkala yang kamu sarankan, lengkap dengan alasannya.', 50)}
    ${area('batas', 'Batasan analisis', 'Sebutkan minimal dua penyederhanaan yang harus diganti prosedur kode pada desain nyata (misalnya penilaian cacat BS 7910, bukaan nozzle, tegangan lokal di sambungan, kurva S-N yang sebenarnya).', 40)}
    ${area('an-ks', 'Kesimpulan', '', 30)}`;
  $('secAttach').innerHTML = `
    <h2 style="margin-top:0">6. Lampiran</h2>
    <p class="noprint">Tempelkan sketsa bejana, tabel perhitungan, atau grafik pendukung bila ada. Gambar tidak ikut tersimpan otomatis, jadi tambahkan sebelum mencetak.</p>
    <input class="noprint" id="files" type="file" accept="image/*" multiple>
    <div id="figs"></div>`;
  const ck = (n, text) => `<label class="check"><input type="checkbox" data-f="ck-${n}"> ${text}</label>`;
  $('secCheck').innerHTML = `
    <h2 style="margin-top:0">Pernyataan sebelum mencetak</h2>
    ${ck(1, 'Langkah hitungan tangan saya tulis sendiri.')}${ck(2, 'Analisis dan rekomendasi saya tulis dengan kata-kata sendiri.')}
    ${ck(3, 'Asumsi dan batasan analisis sudah saya sebutkan.')}${ck(4, 'Saya memahami isi laporan ini dan bisa menjelaskannya bila ditanya.')}`;
}

const hint = (j) => (j.msg && j.status !== 'ok' && j.status !== 'kosong' ? `<tr class="hint"><td></td><td colspan="2">${j.msg}</td></tr>` : '');
function numRow(it) {
  const v = parseNum(fields[it.f]); const j = judgeP7(v, it.key, it.tol);
  const shown = j.status === 'kosong' ? '–' : `${it.life ? sci(v) : fmt(v, it.d)} <span class="badge ${j.status}">${ICON[j.status]} ${j.diff >= 0 ? '+' : ''}${fmt(j.diff, 1)}%</span>`;
  return `<tr><td>${it.name}</td><td><b>${it.life ? sci(it.key) : fmt(it.key, it.d)}</b></td><td>${shown}</td></tr>${hint(j)}`;
}

function update() {
  const k = task.key;
  const items = [
    { name: 'Tebal hitung t (mm)', key: k.tReq, f: 'hT', tol: 1, d: 3 }, { name: 'Pelat standar (mm)', key: k.plate, f: 'hP', tol: 0.5, d: 0 },
    { name: 'Tegangan membran σ (MPa)', key: k.sigma, f: 'hS', tol: 1, d: 1 }, { name: 'Umur N (siklus)', key: k.N, f: 'hN', tol: 2, life: true },
    { name: 'Umur (tahun)', key: k.years, f: 'hY', tol: 2, d: 1 }, { name: 'K pada cacat (MPa√m)', key: k.Kapp, f: 'hK', tol: 2, d: 2 },
    { name: 'a_c tanpa tegangan sisa (mm)', key: k.aC, f: 'hA', tol: 3, d: 1 }, { name: 'K dengan σ + σy (MPa√m)', key: k.KappRes, f: 'hKr', tol: 2, d: 1 },
    { name: 'a_c dengan σ + σy (mm)', key: k.aCres, f: 'hAr', tol: 3, d: 2 },
  ];
  $('outHand').innerHTML = `<table class="map"><thead><tr><th>Besaran</th><th>Kunci</th><th>Hitunganmu (selisih)</th></tr></thead><tbody>${items.map(numRow).join('')}</tbody></table>`;
  const dec = [
    { name: `Fatigue memenuhi ${task.lifeReq} tahun`, f: 'dF', ok: task.passFatigue, why: `Umur ${fmt(k.years, 1)} tahun ${task.passFatigue ? '≥' : '<'} ${task.lifeReq} tahun.` },
    { name: `Cacat ${fmt(task.a, 0)} mm aman dengan tegangan sisa`, f: 'dR', ok: k.passRes, why: `a_c dengan σ + σy = ${fmt(k.aCres, 2)} mm, cacat ${fmt(task.a, 0)} mm ${k.passRes ? 'lebih kecil' : 'lebih besar'}.` },
  ].map((d) => {
    const v = fields[d.f];
    if (!v) return `<tr><td>${d.name}</td><td><b>${d.ok ? 'Memenuhi' : 'Tidak memenuhi'}</b></td><td>–</td></tr>`;
    const same = (v === 'ya') === d.ok;
    return `<tr><td>${d.name}</td><td><b>${d.ok ? 'Memenuhi' : 'Tidak memenuhi'}</b></td><td>${v === 'ya' ? 'Memenuhi' : 'Tidak memenuhi'} <span class="badge ${same ? 'ok' : 'periksa'}">${same ? '✓' : '!'}</span></td></tr>${same ? '' : `<tr class="hint"><td></td><td colspan="2">${d.why}</td></tr>`}`;
  }).join('');
  $('outDec').innerHTML = `<table class="map"><thead><tr><th>Keputusan</th><th>Kunci</th><th>Jawabanmu</th></tr></thead><tbody>${dec}</tbody></table>`;
  $('outAlt').innerHTML = task.E < 1 ? `<table class="map"><thead><tr><th>Besaran</th><th>Kunci</th><th>Hitunganmu (selisih)</th></tr></thead><tbody>${numRow({ name: 'Pelat dengan E = 1,0 (mm)', key: k.plateFull, f: 'aP', tol: 0.5, d: 0 })}${numRow({ name: 'Penghematan tebal (%)', key: k.saving * 100, f: 'aS', tol: 3, d: 1 })}</tbody></table>` : '';
  document.querySelectorAll('[data-wc]').forEach((e) => {
    const n = wordCount(fields[e.dataset.wc]); const min = +e.dataset.min;
    e.textContent = `${n} kata (disarankan minimal ${min})`; e.style.color = n >= min ? 'var(--good)' : 'var(--muted)';
  });
  updateProgress();
}

function required() {
  const r = [
    { name: 'nama', label: 'Nama' }, { name: 'kelas', label: 'Kelas' }, { name: 'tanggal', label: 'Tanggal' },
    { name: 'ringkas', label: 'Ringkasan eksekutif', minWords: 30 }, { name: 'hand', label: 'Langkah hitung', minWords: 40 },
    ...['hT', 'hP', 'hS', 'hN', 'hY', 'hK', 'hA', 'hKr', 'hAr'].map((n) => ({ name: n, label: `Hitungan: ${n}`, number: true })),
    { name: 'dF', label: 'Keputusan fatigue' }, { name: 'dR', label: 'Keputusan patah getas' }, { name: 'alt', label: 'Ulasan pilihan E', minWords: 40 },
    { name: 'rs-f', label: 'Evaluasi fatigue', minWords: 40 }, { name: 'rs-r', label: 'Evaluasi patah getas', minWords: 40 },
    { name: 'rek', label: 'Rekomendasi desain', minWords: 50 }, { name: 'batas', label: 'Batasan analisis', minWords: 40 }, { name: 'an-ks', label: 'Kesimpulan', minWords: 30 },
    ...[1, 2, 3, 4].map((n) => ({ name: `ck-${n}`, label: `Pernyataan ${n}`, checkbox: true })),
  ];
  if (task.E < 1) r.push({ name: 'aP', label: 'Pelat dengan E = 1,0', number: true }, { name: 'aS', label: 'Penghematan tebal', number: true });
  return r;
}

function updateProgress() {
  const req = required();
  const missing = missingItems(fields, req);
  const total = req.length;
  const done = total - missing.length;
  $('progress').innerHTML = `<b>Kelengkapan: ${done} dari ${total} bagian.</b>
    ${imported ? '<p class="note" style="margin:6px 0">Angka diambil dari lembar tugas P7 yang sudah kamu isi. Periksa dan ubah bila perlu.</p>' : ''}
    <div class="bar" aria-hidden="true"><i style="width:${(done / total) * 100}%"></i></div>
    ${missing.length ? `<details><summary>Yang belum terisi (${missing.length})</summary><ul>${missing.map((m) => `<li>${m}</li>`).join('')}</ul></details>` : '<span style="color:var(--good)">Lengkap. Siap dicetak.</span>'}`;
}
function autosize(t) { t.style.height = 'auto'; t.style.height = `${t.scrollHeight + 2}px`; }

const IMPORT_KEYS = /^(h[TPSNYKA]|hKr|hAr|dF|dR|aP|aS)$/;
function importFromSheet(nim) {
  let src = {};
  try { src = JSON.parse(safe.get(`dkp:p7:${nim}`) || '{}'); } catch (_) { src = {}; }
  const out = {};
  for (const [k, v] of Object.entries(src)) if (IMPORT_KEYS.test(k) && String(v).trim() !== '') out[k] = v;
  return out;
}

function bind() {
  document.querySelectorAll('#report [data-f]').forEach((i) => {
    const name = i.dataset.f;
    if (i.type === 'checkbox') i.checked = !!fields[name];
    else if (fields[name] !== undefined) i.value = fields[name];
    if (i.tagName === 'TEXTAREA') autosize(i);
    const onChange = () => {
      fields[name] = i.type === 'checkbox' ? i.checked : i.value;
      if (i.tagName === 'TEXTAREA') autosize(i);
      safe.set(storeKey, JSON.stringify(fields));
      update();
    };
    i.addEventListener('input', onChange);
    if (i.tagName === 'SELECT') i.addEventListener('change', onChange);
  });
  $('files').addEventListener('change', (e) => {
    for (const f of e.target.files) {
      const fig = document.createElement('figure');
      const img = document.createElement('img'); img.src = URL.createObjectURL(f); img.alt = f.name;
      const cap = document.createElement('input'); cap.type = 'text'; cap.placeholder = 'Keterangan gambar'; cap.className = 'figcap';
      fig.append(img, cap); $('figs').appendChild(fig);
    }
    e.target.value = '';
  });
}

function show() {
  const nim = normalizeNim(nimInput.value);
  if (nim.length < 4) { $('report').hidden = true; task = null; return; }
  if (task && task.nim === nim && !$('report').hidden) return;
  safe.set('dkp:nim', nim);
  task = generateP7(nim);
  storeKey = `dkp:lap-p7:${nim}`;
  const saved = safe.get(storeKey);
  imported = false;
  if (saved) { try { fields = JSON.parse(saved); } catch (_) { fields = {}; } } else {
    fields = importFromSheet(nim); imported = Object.keys(fields).length > 0;
    if (imported) safe.set(storeKey, JSON.stringify(fields));
  }
  $('report').hidden = false;
  build(task); bind(); update();
  document.querySelectorAll('#report textarea').forEach(autosize);
}

nimInput.addEventListener('input', show);
nimInput.addEventListener('change', show);
$('printBtn').addEventListener('click', () => window.print());
window.addEventListener('beforeprint', () => document.querySelectorAll('#report textarea').forEach(autosize));
nimInput.value = safe.get('dkp:nim') || '';
show();
