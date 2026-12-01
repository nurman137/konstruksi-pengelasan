import { generateP2, assessConvergent, assessSingular, cleanSeries, judgeP2 } from './tugas2.js';
import { normalizeNim } from './tugas.js';
import { missingItems, parseNum, wordCount } from './laporan.js';
import { $, fmt } from './ui.js';
import { chart, convergentText, singularText, badge } from './p2-bersama.js';

const nimInput = $('nim');
let task = null;
let fields = {};
let storeKey = '';

const safe = {
  get(k) { try { return localStorage.getItem(k); } catch (_) { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch (_) { /* abaikan */ } },
};

/* ---------- Pembuat input ---------- */
const inp = (name, label, opts = {}) => `<div class="ctl"><label for="f_${name}">${label}</label>
  <input id="f_${name}" data-f="${name}" type="${opts.type || 'text'}" ${opts.ph ? `placeholder="${opts.ph}"` : ''} autocomplete="off"></div>`;
const area = (name, label, hint, minWords) => `<div class="ctl wide"><label for="f_${name}">${label}</label>
  ${hint ? `<small>${hint}</small>` : ''}
  <textarea id="f_${name}" data-f="${name}" rows="4"></textarea>
  ${minWords ? `<small class="wc noprint" data-wc="${name}" data-min="${minWords}"></small>` : ''}</div>`;
const num = (name, label, unit) => `<div class="ctl"><label for="f_${name}">${label} ${unit ? `<output>${unit}</output>` : ''}</label>
  <input id="f_${name}" data-f="${name}" type="text" inputmode="decimal" autocomplete="off" placeholder="angka"></div>`;
const cell = (name, ph, label) => `<input data-f="${name}" type="text" inputmode="decimal" autocomplete="off" placeholder="${ph}" aria-label="${label}">`;

function meshTable(tag, cols) {
  const rows = [1, 2, 3, 4, 5].map((i) => `<tr>${cols.map((c) => `<td>${cell(`${tag}-m${i}-${c.id}`, c.ph, `${c.label} baris ${i}`)}</td>`).join('')}<td id="${tag}-m${i}-diff">–</td></tr>`).join('');
  return `<div class="tablewrap"><table class="map"><thead><tr>${cols.map((c) => `<th>${c.label}</th>`).join('')}<th>Selisih terhadap kunci</th></tr></thead><tbody>${rows}</tbody></table></div>`;
}

/* ---------- Bagian laporan ---------- */
function build(t) {
  const A = t.A; const B = t.B;
  const row = (k, v, u) => `<tr><td>${k}</td><td>${v}</td><td>${u}</td></tr>`;

  $('secIdent').innerHTML = `
    <h2 style="margin-top:0">Identitas</h2>
    <div class="controls">
      ${inp('nama', 'Nama lengkap')}
      ${inp('kelas', 'Kelas')}
      ${inp('tanggal', 'Tanggal praktikum', { type: 'date' })}
      ${inp('asisten', 'Dosen atau asisten')}
    </div>
    <p>NIM: <b>${t.nim}</b></p>`;

  $('secData').innerHTML = `
    <h2 style="margin-top:0">1. Tujuan dan data</h2>
    <p><b>Tujuan.</b> Menunjukkan kapan tegangan hasil FEM dapat dipercaya. Pada kasus A, tegangan di tepi lubang suatu pelat konvergen ke nilai teori (Kt · σnet) saat mesh dihaluskan. Pada kasus B, tegangan lentur di serat bawah balok konvergen, sedangkan von Mises di titik beban tidak (singularitas). Hasil dibandingkan dengan hitungan tangan dan dengan kunci.</p>
    <h3>Kasus A: pelat berlubang ditarik</h3>
    <p>Pelat baja, lubang bulat di tengah, ditarik di kedua ujung. E = ${fmt(t.E, 0)} MPa, ν = ${fmt(t.nu, 1)}.</p>
    <div class="tablewrap"><table class="map"><thead><tr><th>Data</th><th>Nilai</th><th>Satuan</th></tr></thead><tbody>
      ${row('Lebar W', fmt(A.W, 0), 'mm')}${row('Diameter lubang d', fmt(A.d, 0), 'mm')}${row('Tebal t', fmt(A.t, 0), 'mm')}${row('Panjang L', fmt(A.L, 0), 'mm')}${row('Gaya tarik F', fmt(A.F, 0), 'N')}
    </tbody></table></div>
    <h3>Kasus B: balok dengan beban titik</h3>
    <p>Balok baja persegi panjang di atas dua tumpuan, beban titik P di tengah bentang.</p>
    <div class="tablewrap"><table class="map"><thead><tr><th>Data</th><th>Nilai</th><th>Satuan</th></tr></thead><tbody>
      ${row('Lebar b', fmt(B.b, 0), 'mm')}${row('Tinggi h', fmt(B.h, 0), 'mm')}${row('Bentang L', fmt(B.L, 0), 'mm')}${row('Beban titik P', fmt(B.P, 0), 'N')}
    </tbody></table></div>`;

  $('secHand').innerHTML = `
    <h2 style="margin-top:0">2. Hitungan tangan kasus A</h2>
    ${area('hand-A', 'Langkah hitung', 'Tulis tiap langkah dengan satuan: r = d/W, Kt (korelasi Peterson), σnet = F/((W − d)·t), σmaks = Kt·σnet, dan Kt berdasarkan penampang utuh. Boleh dengan foto tulisan tangan di lampiran, tetapi ringkas rumus dan angka kuncinya di sini.', 25)}
    <div class="grid two">
      ${num('A-hR', 'Rasio r = d / W', '')}${num('A-hKt', 'Kt (penampang bersih)', '')}
      ${num('A-hNet', 'σnet', 'MPa')}${num('A-hMax', 'σmaks = Kt · σnet', 'MPa')}
      ${num('A-hKtG', 'Kt penampang utuh = σmaks / (F/(W·t))', '')}
    </div>
    <div class="tablewrap" id="handOut"></div>`;

  $('secSetup').innerHTML = `
    <h2 style="margin-top:0">3. Set-up SolidWorks Simulation</h2>
    <div class="controls">
      ${inp('sw-versi', 'Versi SolidWorks')}
      ${inp('sw-material', 'Material dan E yang dipakai', { ph: 'mis. Plain Carbon Steel, E = 210000 MPa' })}
      <div class="ctl"><label for="f_sw-mesh">Jenis mesh</label>
        <select id="f_sw-mesh" data-f="sw-mesh"><option value="">Pilih…</option><option>Mesh standar</option><option>Berbasis kelengkungan</option><option>Berbasis campuran</option></select></div>
      <div class="ctl"><label for="f_sw-kualitas">Kualitas elemen</label>
        <select id="f_sw-kualitas" data-f="sw-kualitas"><option value="">Pilih…</option><option>Draft (orde satu)</option><option>High (orde dua)</option></select></div>
    </div>
    ${area('sw-A', 'Kasus A: tumpuan, beban, dan mesh control', 'Jelaskan penahan di salah satu ujung, cara memberi gaya tarik, dan Mesh Control pada muka lubang (ukuran tiap tingkat). Tulis juga bagaimana kamu membaca tegangan di tepi lubang.', 15)}
    ${area('sw-B', 'Kasus B: tumpuan, beban titik, dan mesh control', 'Jelaskan tumpuan sederhana, cara menerapkan beban pada titik atau garis kecil, dan Mesh Control di sekitar titik beban dan tengah bentang.', 15)}`;

  $('secResult').innerHTML = `
    <h2 style="margin-top:0">4. Hasil dan verifikasi</h2>
    <p>Ukuran elemen disarankan: kasus A (tepi lubang) <b>${t.sizesA.map((s) => fmt(s, 2)).join(' → ')} mm</b>; kasus B (sekitar titik beban dan tengah bentang) <b>${t.sizesB.map((s) => fmt(s, 2)).join(' → ')} mm</b>. Isi tabel dari yang kasar ke halus, minimal tiga baris.</p>
    <h3>Kasus A: tegangan di tepi lubang</h3>
    ${meshTable('A', [{ id: 'size', ph: 'mm', label: 'Ukuran elemen (mm)' }, { id: 'val', ph: 'MPa', label: 'σmaks von Mises (MPa)' }, { id: 'n', ph: 'opsional', label: 'Jumlah elemen' }])}
    <p id="msgA" role="status"></p>
    <svg id="chartA" class="plot" viewBox="0 0 360 190" role="img" aria-label="Tegangan di tepi lubang menurut ukuran elemen" style="max-width:460px"></svg>
    <div class="tablewrap" id="sumA"></div>
    <h3 style="margin-top:24px">Kasus B: dua tegangan, dua perilaku</h3>
    ${meshTable('B', [{ id: 'size', ph: 'mm', label: 'Ukuran elemen (mm)' }, { id: 'sb', ph: 'MPa', label: 'σ bawah tengah (MPa)' }, { id: 'sv', ph: 'MPa', label: 'von Mises maks (MPa)' }, { id: 'd', ph: 'mm', label: 'Lendutan maks (mm)' }])}
    <p id="msgB1" role="status"></p><p id="msgB2" role="status"></p><p id="msgB3" role="status"></p>
    <div class="grid two">
      <svg id="chartB1" class="plot" viewBox="0 0 360 190" role="img" aria-label="Tegangan bawah tengah bentang menurut ukuran elemen"></svg>
      <svg id="chartB2" class="plot" viewBox="0 0 360 190" role="img" aria-label="Tegangan von Mises maksimum menurut ukuran elemen"></svg>
    </div>
    <div class="tablewrap" id="sumB"></div>`;

  $('secAnalysis').innerHTML = `
    <h2 style="margin-top:0">5. Analisis</h2>
    ${area('an-A1', '1. Kasus A: konvergensi tegangan di tepi lubang', 'Bagaimana σmaks berubah saat mesh dihaluskan? Pada ukuran elemen berapa hasilnya cukup konvergen, dan berapa selisihnya terhadap hitungan tangan (Kt · σnet)? Rujuk tabel dan grafik.', 40)}
    ${area('an-A2', '2. Kasus A: Kt penampang bersih dan penampang utuh', 'Mengapa Kt berdasarkan penampang utuh berbeda dari Kt berdasarkan penampang bersih? Nilai mana yang dipakai grafik atau tabel Kt yang kamu temukan?', 30)}
    ${area('an-B1', '3. Kasus B: konvergen dan singular', 'Bandingkan tegangan di serat bawah tengah bentang dengan von Mises di titik beban saat mesh dihaluskan. Mengapa yang satu konvergen dan yang lain terus naik?', 40)}
    ${area('an-B2', '4. Kasus B: akibatnya untuk penilaian kegagalan', 'Jika von Mises di titik beban kamu pakai untuk memeriksa kegagalan, apa yang akan keliru? Apa yang sebaiknya dilakukan, dan apa kaitannya dengan ujung las yang tajam?', 40)}
    ${area('an-ks', 'Kesimpulan', '', 30)}`;

  $('secAttach').innerHTML = `
    <h2 style="margin-top:0">6. Lampiran gambar</h2>
    <p class="noprint">Tempelkan tangkapan layar model dan mesh (termasuk Mesh Control), kontur tegangan von Mises tiap tingkat mesh, dan lokasi pembacaan nilai (Probe). Gambar tidak ikut tersimpan otomatis, jadi tambahkan sebelum mencetak.</p>
    <input class="noprint" id="files" type="file" accept="image/*" multiple>
    <div id="figs"></div>`;

  const ck = (n, text) => `<label class="check"><input type="checkbox" data-f="ck-${n}"> ${text}</label>`;
  $('secCheck').innerHTML = `
    <h2 style="margin-top:0">Pernyataan sebelum mencetak</h2>
    ${ck(1, 'Langkah hitungan tangan saya tulis sendiri.')}
    ${ck(2, 'Angka SolidWorks berasal dari model yang saya buat sendiri.')}
    ${ck(3, 'Lampiran memuat model, mesh, kontur tegangan tiap tingkat mesh, dan lokasi pembacaan nilai.')}
    ${ck(4, 'Saya memahami isi laporan ini dan bisa menjelaskannya bila ditanya.')}`;
}

/* ---------- Perhitungan turunan ---------- */
const rowsOf = (tag, col) => [1, 2, 3, 4, 5].map((i) => ({ size: fields[`${tag}-m${i}-size`], value: fields[`${tag}-m${i}-${col}`] }));
const finest = (rows) => { const s = cleanSeries(rows); return s.length ? s[s.length - 1] : null; };
const tdBadge = (v, j, d) => (j.status === 'kosong' ? '–' : badge(v, j, d));

function update() {
  const A = task.A.key; const B = task.B.key;

  // hitungan tangan A
  const specs = [
    { name: 'Rasio r = d / W', key: A.ratio, f: 'A-hR', tol: 1, d: 3 },
    { name: 'Kt (penampang bersih)', key: A.Kt, f: 'A-hKt', tol: 2, d: 3 },
    { name: 'σnet (MPa)', key: A.sigmaNet, f: 'A-hNet', tol: 1, d: 2 },
    { name: 'σmaks (MPa)', key: A.sigmaMax, f: 'A-hMax', tol: 3, d: 1 },
    { name: 'Kt penampang utuh', key: A.KtGross, f: 'A-hKtG', tol: 3, d: 3, kind: 'hole-hand-gross' },
  ];
  const hrows = specs.map((sp) => {
    const v = parseNum(fields[sp.f]);
    const j = judgeP2(v, sp.key, sp.tol, sp.kind || 'hole-hand');
    return `<tr><td>${sp.name}</td><td><b>${fmt(sp.key, sp.d)}</b></td><td>${tdBadge(v, j, sp.d)}</td></tr>${j.msg && j.status !== 'ok' && j.status !== 'kosong' ? `<tr class="hint"><td></td><td colspan="2">${j.msg}</td></tr>` : ''}`;
  }).join('');
  $('handOut').innerHTML = `<table class="map"><thead><tr><th>Besaran</th><th>Kunci</th><th>Hitunganmu (selisih)</th></tr></thead><tbody>${hrows}</tbody></table>`;

  // kasus A
  const rA = rowsOf('A', 'val');
  $('msgA').innerHTML = convergentText(assessConvergent(rA, A.sigmaMax, 8, 3), 'σmaks di tepi lubang');
  for (let i = 1; i <= 5; i++) {
    const v = parseNum(fields[`A-m${i}-val`]);
    const j = judgeP2(v, A.sigmaMax, 8, 'hole-fem');
    $(`A-m${i}-diff`).innerHTML = j.status === 'kosong' ? '–' : badge(v, j, 1).replace(/^[^<]*/, '');
  }
  chart('chartA', cleanSeries(rA), A.sigmaMax, 'MPa', 'σmaks di tepi lubang', 8);
  const fA = finest(rA);
  const jh = judgeP2(parseNum(fields['A-hMax']), A.sigmaMax, 3, 'hole-hand');
  const jf = fA ? judgeP2(fA.value, A.sigmaMax, 8, 'hole-fem') : { status: 'kosong' };
  $('sumA').innerHTML = `<table class="map"><thead><tr><th>σmaks di tepi lubang (MPa)</th><th>Kunci</th><th>Hitungan tangan</th><th>FEM, mesh terhalus${fA ? ` (${fmt(fA.size, 2)} mm)` : ''}</th></tr></thead>
    <tbody><tr><td>Nilai (selisih terhadap kunci)</td><td><b>${fmt(A.sigmaMax, 1)}</b></td><td>${tdBadge(parseNum(fields['A-hMax']), jh, 1)}</td><td>${fA ? tdBadge(fA.value, jf, 1) : '–'}</td></tr></tbody></table>`;

  // kasus B
  const rb = rowsOf('B', 'sb'); const rv = rowsOf('B', 'sv'); const rd = rowsOf('B', 'd');
  $('msgB1').innerHTML = convergentText(assessConvergent(rb, B.sigma, 10, 3), 'σ serat bawah tengah bentang');
  $('msgB2').innerHTML = singularText(assessSingular(rv));
  $('msgB3').innerHTML = convergentText(assessConvergent(rd, B.delta, 5, 3), 'Lendutan maksimum');
  for (let i = 1; i <= 5; i++) {
    const sb = parseNum(fields[`B-m${i}-sb`]); const d = parseNum(fields[`B-m${i}-d`]);
    const parts = [];
    if (sb > 0) parts.push(`σ bawah ${fmt(((sb - B.sigma) / B.sigma) * 100, 1)}%`);
    if (d > 0) parts.push(`δ ${fmt(((d - B.delta) / B.delta) * 100, 1)}%`);
    $(`B-m${i}-diff`).textContent = parts.length ? parts.join(' · ') : '–';
  }
  chart('chartB1', cleanSeries(rb), B.sigma, 'MPa', 'σ bawah tengah bentang', 10);
  chart('chartB2', cleanSeries(rv), null, 'MPa', 'von Mises maksimum (di titik beban)');
  const fb = finest(rb); const fd = finest(rd); const fv = cleanSeries(rv);
  const jb = fb ? judgeP2(fb.value, B.sigma, 10, 'beam-sigma') : { status: 'kosong' };
  const jd = fd ? judgeP2(fd.value, B.delta, 5, 'beam-delta') : { status: 'kosong' };
  const growth = fv.length >= 2 ? fv[fv.length - 1].value / fv[0].value : null;
  $('sumB').innerHTML = `<table class="map"><thead><tr><th>Besaran</th><th>Kunci</th><th>FEM, mesh terhalus</th></tr></thead><tbody>
    <tr><td>σ serat bawah tengah bentang (MPa)</td><td><b>${fmt(B.sigma, 2)}</b></td><td>${fb ? tdBadge(fb.value, jb, 2) : '–'}</td></tr>
    <tr><td>Lendutan maksimum (mm)</td><td><b>${fmt(B.delta, 3)}</b></td><td>${fd ? tdBadge(fd.value, jd, 3) : '–'}</td></tr>
    <tr><td>Von Mises maksimum di titik beban (MPa)</td><td>tidak ada kunci</td><td>${fv.length ? `${fmt(fv[fv.length - 1].value, 1)}${growth ? ` (×${fmt(growth, 2)} dari mesh terkasar)` : ''}` : '–'}</td></tr>
  </tbody></table>`;

  updateCounters();
  updateProgress();
}

const REQUIRED = [
  { name: 'nama', label: 'Nama' }, { name: 'kelas', label: 'Kelas' }, { name: 'tanggal', label: 'Tanggal praktikum' },
  { name: 'hand-A', label: 'Langkah hitung kasus A', minWords: 25 },
  { name: 'A-hR', label: 'Hitungan: r', number: true }, { name: 'A-hKt', label: 'Hitungan: Kt', number: true }, { name: 'A-hNet', label: 'Hitungan: σnet', number: true },
  { name: 'A-hMax', label: 'Hitungan: σmaks', number: true }, { name: 'A-hKtG', label: 'Hitungan: Kt penampang utuh', number: true },
  { name: 'sw-versi', label: 'Versi SolidWorks' }, { name: 'sw-material', label: 'Material dan E' }, { name: 'sw-mesh', label: 'Jenis mesh' }, { name: 'sw-kualitas', label: 'Kualitas elemen' },
  { name: 'sw-A', label: 'Set-up kasus A', minWords: 15 }, { name: 'sw-B', label: 'Set-up kasus B', minWords: 15 },
  { name: 'an-A1', label: 'Analisis 1', minWords: 40 }, { name: 'an-A2', label: 'Analisis 2', minWords: 30 },
  { name: 'an-B1', label: 'Analisis 3', minWords: 40 }, { name: 'an-B2', label: 'Analisis 4', minWords: 40 }, { name: 'an-ks', label: 'Kesimpulan', minWords: 30 },
  { name: 'ck-1', label: 'Pernyataan 1', checkbox: true }, { name: 'ck-2', label: 'Pernyataan 2', checkbox: true },
  { name: 'ck-3', label: 'Pernyataan 3', checkbox: true }, { name: 'ck-4', label: 'Pernyataan 4', checkbox: true },
];

function updateProgress() {
  const missing = missingItems(fields, REQUIRED);
  let total = REQUIRED.length;
  // tabel mesh: minimal tiga baris terisi di tiap kasus
  total += 2;
  if (cleanSeries(rowsOf('A', 'val')).length < 3) missing.push('Tabel mesh kasus A (minimal 3 baris)');
  if (cleanSeries(rowsOf('B', 'sb')).length < 3) missing.push('Tabel mesh kasus B (minimal 3 baris, kolom σ bawah)');
  const done = total - missing.length;
  $('progress').innerHTML = `<b>Kelengkapan: ${done} dari ${total} bagian.</b>
    <div class="bar" aria-hidden="true"><i style="width:${(done / total) * 100}%"></i></div>
    ${missing.length ? `<details><summary>Yang belum terisi (${missing.length})</summary><ul>${missing.map((m) => `<li>${m}</li>`).join('')}</ul></details>` : '<span style="color:var(--good)">Lengkap. Siap dicetak.</span>'}`;
}

function updateCounters() {
  document.querySelectorAll('[data-wc]').forEach((s) => {
    const n = wordCount(fields[s.dataset.wc]);
    const min = +s.dataset.min;
    s.textContent = `${n} kata (disarankan minimal ${min})`;
    s.style.color = n >= min ? 'var(--good)' : 'var(--muted)';
  });
}

function autosize(t) { t.style.height = 'auto'; t.style.height = `${t.scrollHeight + 2}px`; }

/* ---------- Pengikatan dan penyimpanan ---------- */
function bind() {
  document.querySelectorAll('#report [data-f]').forEach((i) => {
    const name = i.dataset.f;
    if (i.type === 'checkbox') i.checked = !!fields[name];
    else if (fields[name] !== undefined) i.value = fields[name];
    if (i.tagName === 'TEXTAREA') autosize(i);
    i.addEventListener('input', () => {
      fields[name] = i.type === 'checkbox' ? i.checked : i.value;
      if (i.tagName === 'TEXTAREA') autosize(i);
      safe.set(storeKey, JSON.stringify(fields));
      update();
    });
    // pilihan (select) memicu change, bukan input, pada sebagian browser
    if (i.tagName === 'SELECT') i.addEventListener('change', () => { fields[name] = i.value; safe.set(storeKey, JSON.stringify(fields)); update(); });
  });
  $('files').addEventListener('change', (e) => {
    for (const f of e.target.files) {
      const fig = document.createElement('figure');
      const img = document.createElement('img');
      img.src = URL.createObjectURL(f);
      img.alt = f.name;
      const cap = document.createElement('input');
      cap.type = 'text'; cap.placeholder = 'Keterangan gambar'; cap.className = 'figcap';
      fig.append(img, cap);
      $('figs').appendChild(fig);
    }
    e.target.value = '';
  });
}

function show() {
  const nim = normalizeNim(nimInput.value);
  if (nim.length < 4) { $('report').hidden = true; task = null; return; }
  // Jangan bangun ulang jika NIM tidak berubah: membangun ulang saat fokus berpindah menghapus kolom yang baru diketuk.
  if (task && task.nim === nim && !$('report').hidden) return;
  safe.set('dkp:nim', nim);
  task = generateP2(nim);
  storeKey = `dkp:lap-p2:${nim}`;
  try { fields = JSON.parse(safe.get(storeKey) || '{}'); } catch (_) { fields = {}; }
  $('report').hidden = false;
  build(task);
  bind();
  update();
  document.querySelectorAll('#report textarea').forEach(autosize);
}

nimInput.addEventListener('input', show);
nimInput.addEventListener('change', show);
$('printBtn').addEventListener('click', () => window.print());
window.addEventListener('beforeprint', () => document.querySelectorAll('#report textarea').forEach(autosize));
nimInput.value = safe.get('dkp:nim') || '';
show();
