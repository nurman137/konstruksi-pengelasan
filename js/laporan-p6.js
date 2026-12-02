import { generateP6, judgeP6, assessSingular, cleanSeries } from './tugas6.js';
import { normalizeNim } from './tugas.js';
import { missingItems, parseNum, wordCount } from './laporan.js';
import { $, fmt } from './ui.js';
import { chart, ICON } from './p2-bersama.js';

const nimInput = $('nim');
let task = null; let fields = {}; let storeKey = ''; let imported = false;
const safe = {
  get(k) { try { return localStorage.getItem(k); } catch (_) { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch (_) { /* abaikan */ } },
};
const sci = (x) => (x >= 1e4 || x < 1e-2 ? x.toExponential(2).replace('.', ',') : fmt(x, 2));
const inp = (name, label, opts = {}) => `<div class="ctl"><label for="f_${name}">${label}</label>
  <input id="f_${name}" data-f="${name}" type="${opts.type || 'text'}" ${opts.ph ? `placeholder="${opts.ph}"` : ''} autocomplete="off"></div>`;
const area = (name, label, hint, minWords) => `<div class="ctl wide"><label for="f_${name}">${label}</label>
  ${hint ? `<small>${hint}</small>` : ''}
  <textarea id="f_${name}" data-f="${name}" rows="4"></textarea>
  ${minWords ? `<small class="wc noprint" data-wc="${name}" data-min="${minWords}"></small>` : ''}</div>`;
const num = (name, label, unit) => `<div class="ctl"><label for="f_${name}">${label} ${unit ? `<output>${unit}</output>` : ''}</label>
  <input id="f_${name}" data-f="${name}" type="text" inputmode="decimal" autocomplete="off" placeholder="angka"></div>`;
const cell = (name, ph, label) => `<input data-f="${name}" type="text" inputmode="decimal" autocomplete="off" placeholder="${ph}" aria-label="${label}">`;

function build(t) {
  const row = (k, v, u) => `<tr><td>${k}</td><td>${v}</td><td>${u}</td></tr>`;
  $('secIdent').innerHTML = `
    <h2 style="margin-top:0">Identitas</h2>
    <div class="controls">${inp('nama', 'Nama lengkap')}${inp('kelas', 'Kelas')}${inp('tanggal', 'Tanggal praktikum', { type: 'date' })}${inp('asisten', 'Dosen atau asisten')}</div>
    <p>NIM: <b>${t.nim}</b></p>`;
  $('secData').innerHTML = `
    <h2 style="margin-top:0">1. Tujuan dan data</h2>
    <p><b>Tujuan.</b> Menghitung umur las tumpul dalam tahun dengan kurva kelas FAT dan aturan Miner untuk tiga blok beban, memperkirakan keuntungan perbaikan pasca-las, dan memeriksa dengan FEM apa yang boleh dan tidak boleh dibandingkan dengan kurva FAT (tegangan nominal boleh, tegangan di kaki las tajam tidak).</p>
    <div class="tablewrap"><table class="map"><thead><tr><th>Data</th><th>Nilai</th><th>Satuan</th></tr></thead><tbody>
      ${row('Lebar W', fmt(t.W, 0), 'mm')}${row('Tebal t', fmt(t.t, 0), 'mm')}${row(`Kelas FAT (${t.preset.nama})`, fmt(t.FAT, 0), 'MPa')}${row('Perbaikan pasca-las', `naik ${t.k} kelas`, '')}
    </tbody></table></div>
    <div class="tablewrap"><table class="map"><thead><tr><th>Blok</th><th>Fmaks (N)</th><th>Fmin (N)</th><th>n per tahun</th></tr></thead><tbody>
      ${t.blocks.map((b, i) => `<tr><td>${i + 1}</td><td>${fmt(b.Fmax, 0)}</td><td>${fmt(b.Fmin, 0)}</td><td>${fmt(b.n, 0)}</td></tr>`).join('')}</tbody></table></div>`;
  const hr = t.blocks.map((b, i) => `<tr><td>${i + 1}</td><td>${cell(`b${i + 1}-rg`, 'MPa', `Δσ blok ${i + 1}`)}</td><td>${cell(`b${i + 1}-N`, 'siklus', `N blok ${i + 1}`)}</td><td>${cell(`b${i + 1}-D`, 'n/N', `D blok ${i + 1}`)}</td></tr>`).join('');
  $('secHand').innerHTML = `
    <h2 style="margin-top:0">2. Hitungan tangan</h2>
    ${area('hand', 'Langkah hitung', 'Tulis tiap langkah dengan satuan: σ = F/(W·t), Δσ tiap blok, N = 2·10⁶·(FAT/Δσ)³, D = n/N, total D, umur 1/D tahun, Δσeq, dan umur setelah perbaikan.', 25)}
    <div class="tablewrap"><table class="map"><thead><tr><th>Blok</th><th>Δσ (MPa)</th><th>N (siklus)</th><th>D = n/N</th></tr></thead><tbody>${hr}</tbody></table></div>
    <div class="grid two">${num('hD', 'Total D per tahun', '')}${num('hY', 'Umur sambungan', 'tahun')}${num('hEq', 'Δσeq', 'MPa')}${num('hYi', `Umur setelah naik ${t.k} kelas`, 'tahun')}</div>
    <div class="tablewrap" id="outHand"></div>`;
  $('secSetup').innerHTML = `
    <h2 style="margin-top:0">3. Set-up SolidWorks Simulation</h2>
    <div class="controls">
      ${inp('sw-versi', 'Versi SolidWorks')}${inp('sw-material', 'Material dan E', { ph: 'mis. Plain Carbon Steel, E = 210000 MPa' })}
      <div class="ctl"><label for="f_sw-kualitas">Kualitas elemen</label>
        <select id="f_sw-kualitas" data-f="sw-kualitas"><option value="">Pilih…</option><option>Draft (orde satu)</option><option>High (orde dua)</option></select></div>
      <div class="ctl"><label for="f_sw-kaki">Kaki las pada modelmu</label>
        <select id="f_sw-kaki" data-f="sw-kaki"><option value="">Pilih…</option><option>Tajam</option><option>Dibulatkan atau diberi radius</option><option>Tidak dimodelkan (pelat polos)</option></select></div>
    </div>
    ${area('sw-A', 'Pemodelan, tumpuan, dan titik baca', 'Jelaskan tumpuan, cara memberi gaya, di mana tegangan nominal dibaca (jauh dari las dan penjepit), dan bagaimana kaki las dimodelkan.', 15)}`;
  const mr = [1, 2, 3, 4, 5].map((i) => `<tr><td>${cell(`t${i}-size`, 'mm', `Ukuran elemen baris ${i}`)}</td><td>${cell(`t${i}-val`, 'MPa', `von Mises kaki las baris ${i}`)}</td></tr>`).join('');
  $('secResult').innerHTML = `
    <h2 style="margin-top:0">4. Hasil dan verifikasi</h2>
    <div class="grid two">${num('fR', 'Jumlah reaksi tumpuan', 'N')}${num('fPl', 'σ arah tarik jauh dari las', 'MPa')}</div>
    <div class="tablewrap" id="femOut"></div>
    <p>Ukuran elemen disarankan di kaki las: <b>${t.sizes.map((s) => fmt(s, 2)).join(' → ')} mm</b>.</p>
    <div class="tablewrap"><table class="map"><thead><tr><th>Ukuran elemen (mm)</th><th>von Mises di kaki las (MPa)</th></tr></thead><tbody>${mr}</tbody></table></div>
    <p id="msgT" role="status"></p>
    <svg id="chartT" class="plot" viewBox="0 0 360 190" role="img" aria-label="Von Mises di kaki las menurut ukuran elemen" style="max-width:460px"></svg>
    <div class="tablewrap" id="sum"></div>`;
  $('secAnalysis').innerHTML = `
    <h2 style="margin-top:0">5. Analisis</h2>
    ${area('an1', '1. Blok dengan kerusakan terbesar', 'Blok mana yang menyumbang D terbesar, dan mengapa meski jumlah siklusnya bukan yang terbanyak?', 40)}
    ${area('an2', '2. Δσ dihitung penuh', 'Mengapa Δσ dihitung penuh walau Fmin positif pada las apa adanya? Kapan anggapan ini tidak berlaku?', 40)}
    ${area('an3', '3. Umur dan perbaikan', 'Berapa umur dalam tahun, dan berapa setelah perbaikan? Mengapa kenaikan kelas kecil memberi kenaikan umur besar?', 40)}
    ${area('an4', '4. Tegangan di kaki las', 'Mengapa von Mises di kaki las dari FEM tidak boleh dimasukkan ke kurva FAT, dan prosedur apa yang dipakai kode untuk tegangan yang memuat efek geometri las?', 40)}
    ${area('an5', '5. Batas metode', 'Apa batas aturan Miner dan kurva FAT sederhana yang kamu pakai?', 30)}
    ${area('an-ks', 'Kesimpulan', '', 30)}`;
  $('secAttach').innerHTML = `
    <h2 style="margin-top:0">6. Lampiran gambar</h2>
    <p class="noprint">Tempelkan tangkapan layar model, mesh di sekitar las, kontur tegangan nominal, dan lokasi pembacaan nilai. Gambar tidak ikut tersimpan otomatis, jadi tambahkan sebelum mencetak.</p>
    <input class="noprint" id="files" type="file" accept="image/*" multiple>
    <div id="figs"></div>`;
  const ck = (n, text) => `<label class="check"><input type="checkbox" data-f="ck-${n}"> ${text}</label>`;
  $('secCheck').innerHTML = `
    <h2 style="margin-top:0">Pernyataan sebelum mencetak</h2>
    ${ck(1, 'Langkah hitungan tangan saya tulis sendiri.')}${ck(2, 'Angka SolidWorks berasal dari model yang saya buat sendiri.')}
    ${ck(3, 'Lampiran memuat model, mesh, kontur tegangan, dan lokasi pembacaan nilai.')}${ck(4, 'Saya memahami isi laporan ini dan bisa menjelaskannya bila ditanya.')}`;
}

const series6 = () => [1, 2, 3, 4, 5].map((i) => ({ size: fields[`t${i}-size`], value: fields[`t${i}-val`] }));
const hint = (j) => (j.msg && j.status !== 'ok' && j.status !== 'kosong' ? `<tr class="hint"><td></td><td colspan="2">${j.msg}</td></tr>` : '');

function update() {
  const k = task.key;
  const items = [];
  k.rows.forEach((r, i) => {
    items.push({ name: `Blok ${i + 1}: Δσ (MPa)`, key: r.range, f: `b${i + 1}-rg`, tol: 1, d: 2 });
    items.push({ name: `Blok ${i + 1}: N (siklus)`, key: r.N, f: `b${i + 1}-N`, tol: 2, life: true });
    items.push({ name: `Blok ${i + 1}: D = n/N`, key: r.D, f: `b${i + 1}-D`, tol: 3, d: 4 });
  });
  items.push({ name: 'Total D', key: k.D, f: 'hD', tol: 3, d: 4 }, { name: 'Umur (tahun)', key: k.years, f: 'hY', tol: 3, d: 2 },
    { name: 'Δσeq (MPa)', key: k.deq, f: 'hEq', tol: 2, d: 2 }, { name: `Umur setelah naik ${task.k} kelas (tahun)`, key: k.yearsImproved, f: 'hYi', tol: 3, d: 2 });
  const body = items.map((it) => {
    const v = parseNum(fields[it.f]); const j = judgeP6(v, it.key, it.tol);
    const keyTxt = it.life ? sci(it.key) : fmt(it.key, it.d);
    const shown = j.status === 'kosong' ? '–' : `${it.life ? sci(v) : fmt(v, it.d)} <span class="badge ${j.status}">${ICON[j.status]} ${j.diff >= 0 ? '+' : ''}${fmt(j.diff, 1)}%</span>`;
    return `<tr><td>${it.name}</td><td><b>${keyTxt}</b></td><td>${shown}</td></tr>${hint(j)}`;
  }).join('');
  $('outHand').innerHTML = `<table class="map"><thead><tr><th>Besaran</th><th>Kunci</th><th>Hitunganmu (selisih)</th></tr></thead><tbody>${body}</tbody></table>`;
  const fem = [
    { name: 'Jumlah reaksi tumpuan (N)', key: k.big.Fmax, f: 'fR', tol: 1, d: 0 },
    { name: 'σ arah tarik jauh dari las (MPa)', key: k.big.smax, f: 'fPl', tol: 5, d: 1 },
  ].map((it) => {
    const v = parseNum(fields[it.f]); const j = judgeP6(v, it.key, it.tol);
    return `<tr><td>${it.name}</td><td><b>${fmt(it.key, it.d)}</b></td><td>${j.status === 'kosong' ? '–' : `${fmt(v, it.d)} <span class="badge ${j.status}">${ICON[j.status]} ${fmt(j.diff, 1)}%</span>`}</td></tr>${hint(j)}`;
  }).join('');
  $('femOut').innerHTML = `<table class="map"><thead><tr><th>Pemeriksaan model</th><th>Kunci (statika)</th><th>FEM-mu (selisih)</th></tr></thead><tbody>${fem}</tbody></table>`;
  const s = series6(); const a = assessSingular(s);
  const c = { singular: 'var(--bad)', konvergen: 'var(--warn)', 'tidak-jelas': 'var(--warn)', kurang: 'var(--muted)' }[a.status];
  const msg = {
    kurang: `Isi minimal tiga ukuran elemen (baru ${a.n}).`,
    singular: `<b>Von Mises di kaki las: naik terus</b> (×${fmt(a.total || 0, 2)}). Singularitas pada sudut tajam; angka ini tidak boleh dimasukkan ke kurva kelas FAT.`,
    konvergen: '<b>Von Mises di kaki las tampak stabil.</b> Tidak lazim untuk sudut tajam; jelaskan pilihan pemodelanmu di laporan.',
    'tidak-jelas': '<b>Pola belum jelas.</b> Perhalus daerah kaki las secara konsisten.',
  }[a.status];
  $('msgT').innerHTML = `<span style="color:${c}">${msg}</span>`;
  const cl = cleanSeries(s);
  chart('chartT', cl, null, 'MPa', 'von Mises di kaki las');
  const fin = cl.length ? cl[cl.length - 1] : null;
  $('sum').innerHTML = `<table class="map"><thead><tr><th>Ringkasan</th><th>Hitungan tangan</th><th>FEM</th></tr></thead><tbody>
    <tr><td>Umur sambungan (tahun)</td><td><b>${fmt(k.years, 1)}</b></td><td>tidak dihitung dari FEM</td></tr>
    <tr><td>σ nominal jauh dari las (MPa)</td><td><b>${fmt(k.big.smax, 1)}</b></td><td>${parseNum(fields.fPl) > 0 ? fmt(parseNum(fields.fPl), 1) : '–'}</td></tr>
    <tr><td>von Mises di kaki las (MPa)</td><td>tidak ada kunci</td><td>${fin ? `${fmt(fin.value, 1)} (${a.status === 'singular' ? 'naik terus' : 'pola: ' + a.status})` : '–'}</td></tr></tbody></table>`;
  document.querySelectorAll('[data-wc]').forEach((e) => {
    const n = wordCount(fields[e.dataset.wc]); const min = +e.dataset.min;
    e.textContent = `${n} kata (disarankan minimal ${min})`; e.style.color = n >= min ? 'var(--good)' : 'var(--muted)';
  });
  updateProgress();
}

const REQUIRED = [
  { name: 'nama', label: 'Nama' }, { name: 'kelas', label: 'Kelas' }, { name: 'tanggal', label: 'Tanggal praktikum' },
  { name: 'hand', label: 'Langkah hitung', minWords: 25 },
  ...[1, 2, 3].flatMap((i) => ['rg', 'N', 'D'].map((c) => ({ name: `b${i}-${c}`, label: `Blok ${i}: ${c}`, number: true }))),
  ...['hD', 'hY', 'hEq', 'hYi'].map((n) => ({ name: n, label: `Hitungan: ${n}`, number: true })),
  { name: 'sw-versi', label: 'Versi SolidWorks' }, { name: 'sw-material', label: 'Material dan E' }, { name: 'sw-kualitas', label: 'Kualitas elemen' },
  { name: 'sw-kaki', label: 'Kaki las pada model' }, { name: 'sw-A', label: 'Set-up studi', minWords: 15 },
  { name: 'fR', label: 'Reaksi tumpuan', number: true }, { name: 'fPl', label: 'σ nominal FEM', number: true },
  { name: 'an1', label: 'Analisis 1', minWords: 40 }, { name: 'an2', label: 'Analisis 2', minWords: 40 }, { name: 'an3', label: 'Analisis 3', minWords: 40 },
  { name: 'an4', label: 'Analisis 4', minWords: 40 }, { name: 'an5', label: 'Analisis 5', minWords: 30 }, { name: 'an-ks', label: 'Kesimpulan', minWords: 30 },
  ...[1, 2, 3, 4].map((n) => ({ name: `ck-${n}`, label: `Pernyataan ${n}`, checkbox: true })),
];

function updateProgress() {
  const missing = missingItems(fields, REQUIRED);
  const total = REQUIRED.length + 1;
  if (cleanSeries(series6()).length < 3) missing.push('Tabel mesh kaki las (minimal 3 baris)');
  const done = total - missing.length;
  $('progress').innerHTML = `<b>Kelengkapan: ${done} dari ${total} bagian.</b>
    ${imported ? '<p class="note" style="margin:6px 0">Angka diambil dari lembar tugas P6 yang sudah kamu isi. Periksa dan ubah bila perlu.</p>' : ''}
    <div class="bar" aria-hidden="true"><i style="width:${(done / total) * 100}%"></i></div>
    ${missing.length ? `<details><summary>Yang belum terisi (${missing.length})</summary><ul>${missing.map((m) => `<li>${m}</li>`).join('')}</ul></details>` : '<span style="color:var(--good)">Lengkap. Siap dicetak.</span>'}`;
}
function autosize(t) { t.style.height = 'auto'; t.style.height = `${t.scrollHeight + 2}px`; }

const IMPORT_KEYS = /^(b\d-|h[DYE]|hYi|fR|fPl|t\d-)/;
function importFromSheet(nim) {
  let src = {};
  try { src = JSON.parse(safe.get(`dkp:p6:${nim}`) || '{}'); } catch (_) { src = {}; }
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
  task = generateP6(nim);
  storeKey = `dkp:lap-p6:${nim}`;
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
