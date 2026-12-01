import { generateP4, assessMid, assessEnd, bandCheck, judgeP4 } from './tugas4.js';
import { cleanSeries } from './tugas2.js';
import { normalizeNim } from './tugas.js';
import { chart, badge } from './p2-bersama.js';
import { $, fmt } from './ui.js';

const parse = (v) => parseFloat(String(v ?? '').replace(',', '.'));
const nimInput = $('nim');
let task = null;
let fields = {};
let storeKey = '';
const safe = {
  get(k) { try { return localStorage.getItem(k); } catch (_) { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch (_) { /* abaikan */ } },
};

/* ---------- Pembuat tabel isian ---------- */
const cell = (name, ph, label) => `<input data-f="${name}" type="text" inputmode="decimal" autocomplete="off" placeholder="${ph}" aria-label="${label}">`;
const numField = (name, label, unit) => `<div class="ctl"><label for="f_${name}">${label} ${unit ? `<output>${unit}</output>` : ''}</label>
  <input id="f_${name}" data-f="${name}" type="text" inputmode="decimal" autocomplete="off" placeholder="angka"></div>`;
function meshTable(tag, cols) {
  const rows = [1, 2, 3, 4, 5].map((i) => `<tr>${cols.map((c) => `<td>${cell(`${tag}-m${i}-${c.id}`, c.ph, `${c.label} baris ${i}`)}</td>`).join('')}<td id="${tag}-m${i}-diff">–</td></tr>`).join('');
  return `<div class="tablewrap"><table class="map"><thead><tr>${cols.map((c) => `<th>${c.label}</th>`).join('')}<th>${tag === 'A' ? 'Rasio mid / nominal' : 'Rasio dekat / jauh'}</th></tr></thead><tbody>${rows}</tbody></table></div>`;
}

/* ---------- Teks penilaian pola ---------- */
const col = { good: 'var(--good)', warn: 'var(--warn)', bad: 'var(--bad)', mute: 'var(--muted)' };
const span = (c, h) => `<span style="color:${col[c]}">${h}</span>`;
const lastChange = (a) => (a.ratios && a.ratios.length ? Math.abs(a.ratios[a.ratios.length - 1] - 1) * 100 : 0);

function midText(a, band, nominal) {
  if (a.status === 'kurang') return span('mute', `Isi minimal tiga ukuran elemen untuk von Mises di tengah las (baru ${a.n}).`);
  if (a.status === 'singular') return span('warn', `<b>Von Mises di tengah las: naik terus</b> (×${fmt(a.total, 2)} dari mesh kasar ke halus). Ini tidak biasa untuk titik di tengah las. Cek apakah titik baca benar-benar di tengah panjang las pada bidang throat, bukan dekat ujung atau kaki las.`);
  if (a.status === 'tidak-jelas') return span('warn', '<b>Von Mises di tengah las: pola belum jelas.</b> Naik-turun antar mesh bisa berarti mesh belum seragam di sekitar las atau titik baca bergeser. Baca di titik yang sama pada tiap mesh.');
  const stable = `<b>Von Mises di tengah las: stabil</b> (perubahan terakhir ${fmt(lastChange(a), 1)}%).`;
  if (band.status === 'wajar') return span('good', `${stable} Nilai terhalus ${fmt(band.ratio, 2)} × nominal (${fmt(nominal, 1)} MPa): dalam rentang wajar.`);
  if (band.status === 'rendah') return span('warn', `${stable} Tetapi nilainya hanya ${fmt(band.ratio, 2)} × nominal, di bawah rentang wajar (0,4 sampai 1,3). Cek titik baca (throat, bukan permukaan las), komponen tegangan yang dibaca, dan satuan.`);
  return span('warn', `${stable} Tetapi nilainya ${fmt(band.ratio, 2)} × nominal, di atas rentang wajar (0,4 sampai 1,3). Cek apakah titik baca tidak dekat ujung las, dan apakah beban sesuai.`);
}
function endText(a, label) {
  if (a.status === 'kurang') return span('mute', `Isi minimal tiga ukuran elemen untuk ${label} (baru ${a.n}).`);
  if (a.status === 'singular') return span('bad', `<b>${label}: naik terus</b> (×${fmt(a.total, 2)}). Ini singularitas pada sudut tajam: angkanya tidak menuju batas dan <b>tidak boleh dipakai untuk menilai kekuatan las</b>. Bandingkan dengan tegangan nominal di throat.`);
  if (a.status === 'konvergen') return span('warn', `<b>${label}: tampak stabil.</b> Tidak lazim pada ujung atau kaki las yang tajam. Mungkin ujung las kamu bulatkan atau mesh belum cukup halus di sana. Coba perhalus satu tingkat lagi, atau jelaskan di laporan pilihan pemodelan yang membuatnya stabil.`);
  return span('warn', `<b>${label}: pola belum jelas.</b> Pastikan mesh di sekitar titik itu diperhalus secara konsisten.`);
}

const finest = (rows) => { const s = cleanSeries(rows); return s.length ? s[s.length - 1] : null; };
const rowsOf = (tag, col2) => [1, 2, 3, 4, 5].map((i) => ({ size: fields[`${tag}-m${i}-size`], value: fields[`${tag}-m${i}-${col2}`] }));
const tdBadge = (v, j, d) => (j.status === 'kosong' ? '–' : badge(v, j, d));

function handTable(specs, outId) {
  const rows = specs.map((sp) => {
    const v = parse(fields[sp.f]);
    const j = judgeP4(v, sp.key, sp.tol, sp.kind || 'hand');
    return `<tr><td>${sp.name}</td><td><b>${fmt(sp.key, sp.d)}</b></td><td>${tdBadge(v, j, sp.d)}</td></tr>${j.msg && j.status !== 'ok' && j.status !== 'kosong' ? `<tr class="hint"><td></td><td colspan="2">${j.msg}</td></tr>` : ''}`;
  }).join('');
  $(outId).innerHTML = `<table class="map"><thead><tr><th>Besaran</th><th>Kunci</th><th>Hitunganmu (selisih)</th></tr></thead><tbody>${rows}</tbody></table>`;
}

/* ---------- Pembaruan turunan ---------- */
function update() {
  const A = task.A; const B = task.B;
  const kA = A.key; const kB = B.key;

  handTable([
    { name: 'Throat a (mm)', key: kA.a, f: 'A-ha', tol: 1, d: 3 },
    { name: 'Kapasitas dua las (kN)', key: kA.capKN, f: 'A-hcap', tol: 1, d: 1 },
    { name: 'Pemanfaatan F / kapasitas (%)', key: kA.util * 100, f: 'A-hutil', tol: 2, d: 1 },
    { name: 'τ nominal di throat (MPa)', key: kA.tauNom, f: 'A-htau', tol: 2, d: 1 },
    { name: 'Von Mises nominal √3·τ (MPa)', key: kA.vmNom, f: 'A-hvm', tol: 2, d: 1 },
    { name: 'σ nominal di pelat F/(b·t) (MPa)', key: kA.sigmaPlate, f: 'A-hpl', tol: 1, d: 1 },
  ], 'outHandA');
  handTable([
    { name: 'J (mm³)', key: kB.J, f: 'B-hJ', tol: 1, d: 0 },
    { name: 'Geser langsung P/(2l) (N/mm)', key: kB.direct, f: 'B-hdir', tol: 1, d: 1 },
    { name: 'fmaks di sudut sisi beban (N/mm)', key: kB.fmax, f: 'B-hfmax', tol: 2, d: 1 },
    { name: 'Leg perlu z (mm)', key: kB.zReq, f: 'B-hz', tol: 2, d: 2 },
    { name: `Pemanfaatan leg ${fmt(B.z, 1)} mm (%)`, key: kB.util * 100, f: 'B-hutil', tol: 2, d: 1 },
    { name: 'Rasio gaya las dekat / jauh', key: kB.ratioNearFar, f: 'B-hratio', tol: 3, d: 2 },
  ], 'outHandB');

  // kewarasan model FEM
  const sane = (items, outId) => {
    const rows = items.map((sp) => {
      const v = parse(fields[sp.f]);
      const j = judgeP4(v, sp.key, sp.tol, sp.kind);
      return `<tr><td>${sp.name}</td><td><b>${fmt(sp.key, sp.d)}</b></td><td>${tdBadge(v, j, sp.d)}</td></tr>${j.msg && j.status !== 'ok' && j.status !== 'kosong' ? `<tr class="hint"><td></td><td colspan="2">${j.msg}</td></tr>` : ''}`;
    }).join('');
    $(outId).innerHTML = `<table class="map"><thead><tr><th>Pemeriksaan model</th><th>Kunci (statika)</th><th>FEM-mu (selisih)</th></tr></thead><tbody>${rows}</tbody></table>`;
  };
  sane([
    { name: 'Jumlah reaksi tumpuan (N) = F', key: A.F * 1000, f: 'A-fR', tol: 1, d: 0, kind: 'react' },
    { name: 'σ arah tarik di pelat, jauh dari las (MPa)', key: kA.sigmaPlate, f: 'A-fPl', tol: 5, d: 1, kind: 'plate' },
  ], 'outFemA');
  sane([{ name: 'Jumlah reaksi tumpuan (N) = P', key: B.P, f: 'B-fR', tol: 1, d: 0, kind: 'react' }], 'outFemB');

  // kasus A: pola tegangan
  const rMid = rowsOf('A', 'mid'); const rEnd = rowsOf('A', 'end');
  const aMid = assessMid(rMid); const aEnd = assessEnd(rEnd);
  const fMid = finest(rMid);
  const band = fMid ? bandCheck(fMid.value, kA.vmNom) : { status: 'kosong' };
  $('msgA1').innerHTML = midText(aMid, band, kA.vmNom);
  $('msgA2').innerHTML = endText(aEnd, 'Von Mises di ujung atau kaki las');
  for (let i = 1; i <= 5; i++) {
    const v = parse(fields[`A-m${i}-mid`]);
    $(`A-m${i}-diff`).textContent = v > 0 ? `${fmt(v / kA.vmNom, 2)} × nominal` : '–';
  }
  chart('chartA1', cleanSeries(rMid), kA.vmNom, 'MPa', 'von Mises di tengah las', null, 'nominal');
  chart('chartA2', cleanSeries(rEnd), null, 'MPa', 'von Mises di ujung atau kaki las');

  // kasus B
  const rNear = rowsOf('B', 'near'); const rFar = rowsOf('B', 'far');
  $('msgB1').innerHTML = endText(assessEnd(rNear), 'Von Mises maksimum di las sisi dekat beban');
  $('msgB2').innerHTML = endText(assessEnd(rFar), 'Von Mises maksimum di las sisi jauh');
  const nN = finest(rNear); const nF = finest(rFar);
  if (nN && nF && nN.size === nF.size) {
    const ratio = nN.value / nF.value;
    $('msgB3').innerHTML = ratio > 1
      ? span('good', `<b>Las sisi dekat beban lebih terbebani</b> pada mesh terhalus: rasio ${fmt(ratio, 2)}. Sesuai prediksi hitungan tangan (rasio gaya las ${fmt(kB.ratioNearFar, 2)}).`)
      : span('warn', `<b>Rasio dekat / jauh = ${fmt(ratio, 2)}, tidak lebih dari 1.</b> Hitungan tangan memprediksi las sisi dekat beban lebih terbebani (rasio ${fmt(kB.ratioNearFar, 2)}). Cek arah beban dan di sisi mana eksentrisitasnya.`);
  } else $('msgB3').innerHTML = span('mute', 'Isi kedua kolom pada ukuran elemen yang sama untuk membandingkan sisi dekat dan jauh.');
  for (let i = 1; i <= 5; i++) {
    const a = parse(fields[`B-m${i}-near`]); const b = parse(fields[`B-m${i}-far`]);
    $(`B-m${i}-diff`).textContent = a > 0 && b > 0 ? `${fmt(a / b, 2)}` : '–';
  }
  chart('chartB1', cleanSeries(rNear), null, 'MPa', 'von Mises maks, las dekat beban');
  chart('chartB2', cleanSeries(rFar), null, 'MPa', 'von Mises maks, las jauh dari beban');
}

/* ---------- Pengikatan dan penyimpanan ---------- */
function bind() {
  document.querySelectorAll('#task [data-f]').forEach((i) => {
    const name = i.dataset.f;
    if (fields[name] !== undefined) i.value = fields[name];
    i.addEventListener('input', () => {
      fields[name] = i.value;
      safe.set(storeKey, JSON.stringify(fields));
      update();
    });
  });
}

function show() {
  const nim = normalizeNim(nimInput.value);
  if (nim.length < 4) { $('task').hidden = true; task = null; return; }
  // Jangan bangun ulang jika NIM tidak berubah (peristiwa change saat fokus berpindah menghapus kolom yang baru diketuk).
  if (task && task.nim === nim && !$('task').hidden) return;
  safe.set('dkp:nim', nim);
  task = generateP4(nim);
  storeKey = `dkp:p4:${nim}`;
  try { fields = JSON.parse(safe.get(storeKey) || '{}'); } catch (_) { fields = {}; }
  $('task').hidden = false;
  $('nimShow').textContent = nim;
  $('fu').textContent = fmt(task.fu, 0); $('bw').textContent = fmt(task.bw, 2);
  const A = task.A; const B = task.B;
  const row = (k, v, u) => `<tr><td>${k}</td><td>${v}</td><td>${u}</td></tr>`;
  $('dataA').innerHTML = `<thead><tr><th>Data</th><th>Nilai</th><th>Satuan</th></tr></thead><tbody>
    ${row('Lebar pelat b', fmt(A.b, 0), 'mm')}${row('Tebal pelat t', fmt(A.t, 0), 'mm')}${row('Leg las z', fmt(A.z, 1), 'mm')}${row('Panjang tiap las L', fmt(A.L, 0), 'mm')}${row('Gaya tarik F', fmt(A.F, 0), 'kN')}</tbody>`;
  $('dataB').innerHTML = `<thead><tr><th>Data</th><th>Nilai</th><th>Satuan</th></tr></thead><tbody>
    ${row('Beban P', fmt(B.P / 1000, 0), 'kN')}${row('Eksentrisitas e', fmt(B.e, 0), 'mm')}${row('Panjang tiap las l', fmt(B.l, 0), 'mm')}${row('Jarak antar las d', fmt(B.d, 0), 'mm')}${row('Leg las z', fmt(B.z, 1), 'mm')}</tbody>`;
  $('sizes').innerHTML = `<div class="grid two">
    <div class="stat"><div class="k">Ukuran elemen disarankan, kasus A (sekitar las)</div><div class="v" style="font-size:1rem">${task.sizesA.map((s) => fmt(s, 2)).join(' → ')} mm</div><div class="u">kasar → halus = z, z/2, z/4, z/8</div></div>
    <div class="stat"><div class="k">Ukuran elemen disarankan, kasus B (sekitar las)</div><div class="v" style="font-size:1rem">${task.sizesB.map((s) => fmt(s, 2)).join(' → ')} mm</div><div class="u">kasar → halus = z, z/2, z/4, z/8</div></div></div>`;
  $('handA').innerHTML = numField('A-ha', 'Throat a', 'mm') + numField('A-hcap', 'Kapasitas dua las', 'kN') + numField('A-hutil', 'Pemanfaatan', '%')
    + numField('A-htau', 'τ nominal di throat', 'MPa') + numField('A-hvm', 'Von Mises nominal', 'MPa') + numField('A-hpl', 'σ nominal di pelat', 'MPa');
  $('handB').innerHTML = numField('B-hJ', 'J', 'mm³') + numField('B-hdir', 'Geser langsung', 'N/mm') + numField('B-hfmax', 'fmaks', 'N/mm')
    + numField('B-hz', 'Leg perlu z', 'mm') + numField('B-hutil', `Pemanfaatan leg ${fmt(B.z, 1)} mm`, '%') + numField('B-hratio', 'Rasio dekat / jauh', '');
  $('femA').innerHTML = numField('A-fR', 'Jumlah reaksi tumpuan', 'N') + numField('A-fPl', 'σ arah tarik di pelat (jauh dari las)', 'MPa');
  $('femB').innerHTML = numField('B-fR', 'Jumlah reaksi tumpuan', 'N');
  $('meshA').innerHTML = meshTable('A', [{ id: 'size', ph: 'mm', label: 'Ukuran elemen (mm)' }, { id: 'mid', ph: 'MPa', label: 'von Mises tengah las (MPa)' }, { id: 'end', ph: 'MPa', label: 'von Mises ujung las (MPa)' }]);
  $('meshB').innerHTML = meshTable('B', [{ id: 'size', ph: 'mm', label: 'Ukuran elemen (mm)' }, { id: 'near', ph: 'MPa', label: 'vM maks las dekat beban (MPa)' }, { id: 'far', ph: 'MPa', label: 'vM maks las jauh (MPa)' }]);
  bind();
  update();
}

nimInput.addEventListener('input', show);
nimInput.addEventListener('change', show);
nimInput.value = safe.get('dkp:nim') || '';
show();
