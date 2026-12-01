import { generateP4, assessMid, assessEnd, bandCheck, judgeP4 } from './tugas4.js';
import { cleanSeries } from './tugas2.js';
import { normalizeNim } from './tugas.js';
import { missingItems, parseNum, wordCount } from './laporan.js';
import { $, fmt } from './ui.js';
import { chart, badge } from './p2-bersama.js';
import { span, midText, endText } from './p4-bersama.js';

const nimInput = $('nim');
let task = null;
let fields = {};
let storeKey = '';
let imported = false;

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
  return `<div class="tablewrap"><table class="map"><thead><tr>${cols.map((c) => `<th>${c.label}</th>`).join('')}<th>${tag === 'A' ? 'Rasio mid / nominal' : 'Rasio dekat / jauh'}</th></tr></thead><tbody>${rows}</tbody></table></div>`;
}

/* ---------- Bagian laporan ---------- */
function build(t) {
  const A = t.A; const B = t.B;
  const row = (k, v, u) => `<tr><td>${k}</td><td>${v}</td><td>${u}</td></tr>`;

  $('secIdent').innerHTML = `
    <h2 style="margin-top:0">Identitas</h2>
    <div class="controls">
      ${inp('nama', 'Nama lengkap')}${inp('kelas', 'Kelas')}${inp('tanggal', 'Tanggal praktikum', { type: 'date' })}${inp('asisten', 'Dosen atau asisten')}
    </div>
    <p>NIM: <b>${t.nim}</b></p>`;

  $('secData').innerHTML = `
    <h2 style="margin-top:0">1. Tujuan dan data</h2>
    <p><b>Tujuan.</b> Menghitung kekuatan las sudut pada dua sambungan dengan hitungan tangan, lalu memeriksa apa yang dikatakan FEM: bagian mana yang bisa dipercaya (tegangan di tengah las, reaksi, dan tegangan pelat jauh dari las), dan bagian mana yang tidak (tegangan di ujung atau kaki las yang tajam, yang tidak konvergen).</p>
    <p>Baja S355: fu = ${fmt(t.fu, 0)} MPa, βw = ${fmt(t.bw, 2)}, γM2 = 1,25, fy = 355 MPa, E = ${fmt(t.E, 0)} MPa, ν = ${fmt(t.nu, 1)}.</p>
    <h3>Kasus A: sambungan tumpang pelat tarik (dua las sudut memanjang)</h3>
    <div class="tablewrap"><table class="map"><thead><tr><th>Data</th><th>Nilai</th><th>Satuan</th></tr></thead><tbody>
      ${row('Lebar pelat b', fmt(A.b, 0), 'mm')}${row('Tebal pelat t', fmt(A.t, 0), 'mm')}${row('Leg las z', fmt(A.z, 1), 'mm')}${row('Panjang tiap las L', fmt(A.L, 0), 'mm')}${row('Gaya tarik F', fmt(A.F, 0), 'kN')}
    </tbody></table></div>
    <h3>Kasus B: braket dengan beban eksentris (dua las vertikal)</h3>
    <div class="tablewrap"><table class="map"><thead><tr><th>Data</th><th>Nilai</th><th>Satuan</th></tr></thead><tbody>
      ${row('Beban P', fmt(B.P / 1000, 0), 'kN')}${row('Eksentrisitas e', fmt(B.e, 0), 'mm')}${row('Panjang tiap las l', fmt(B.l, 0), 'mm')}${row('Jarak antar las d', fmt(B.d, 0), 'mm')}${row('Leg las z', fmt(B.z, 1), 'mm')}
    </tbody></table></div>`;

  $('secHand').innerHTML = `
    <h2 style="margin-top:0">2. Hitungan tangan</h2>
    <h3>Kasus A</h3>
    ${area('hand-A', 'Langkah hitung kasus A', 'Tulis tiap langkah dengan satuan: throat a = z/√2, fvw,d, kapasitas dua las, pemanfaatan, τ nominal di throat, von Mises nominal √3·τ, dan σ pelat F/(b·t).', 25)}
    <div class="grid two">
      ${num('A-ha', 'Throat a', 'mm')}${num('A-hcap', 'Kapasitas dua las', 'kN')}${num('A-hutil', 'Pemanfaatan', '%')}
      ${num('A-htau', 'τ nominal di throat', 'MPa')}${num('A-hvm', 'Von Mises nominal', 'MPa')}${num('A-hpl', 'σ nominal di pelat', 'MPa')}
    </div>
    <div class="tablewrap" id="outHandA"></div>
    <h3>Kasus B</h3>
    ${area('hand-B', 'Langkah hitung kasus B', 'Tulis tiap langkah dengan satuan: J, geser langsung, fx dan fy torsi, fmaks di sudut sisi beban, leg perlu, pemanfaatan leg yang diberikan, dan rasio gaya las dekat terhadap jauh.', 25)}
    <div class="grid two">
      ${num('B-hJ', 'J', 'mm³')}${num('B-hdir', 'Geser langsung', 'N/mm')}${num('B-hfmax', 'fmaks', 'N/mm')}
      ${num('B-hz', 'Leg perlu z', 'mm')}${num('B-hutil', `Pemanfaatan leg ${fmt(B.z, 1)} mm`, '%')}${num('B-hratio', 'Rasio dekat / jauh', '')}
    </div>
    <div class="tablewrap" id="outHandB"></div>`;

  $('secSetup').innerHTML = `
    <h2 style="margin-top:0">3. Set-up SolidWorks Simulation dan pemodelan las</h2>
    <div class="controls">
      ${inp('sw-versi', 'Versi SolidWorks')}
      ${inp('sw-material', 'Material dan E yang dipakai', { ph: 'mis. Plain Carbon Steel, E = 210000 MPa' })}
      <div class="ctl"><label for="f_sw-mesh">Jenis mesh</label>
        <select id="f_sw-mesh" data-f="sw-mesh"><option value="">Pilih…</option><option>Mesh standar</option><option>Berbasis kelengkungan</option><option>Berbasis campuran</option></select></div>
      <div class="ctl"><label for="f_sw-kualitas">Kualitas elemen</label>
        <select id="f_sw-kualitas" data-f="sw-kualitas"><option value="">Pilih…</option><option>Draft (orde satu)</option><option>High (orde dua)</option></select></div>
      <div class="ctl"><label for="f_sw-ujung">Ujung atau kaki las pada modelmu</label>
        <select id="f_sw-ujung" data-f="sw-ujung"><option value="">Pilih…</option><option>Tajam (segitiga tanpa pembulatan)</option><option>Dibulatkan atau diberi radius</option><option>Konektor las atau pemodelan lain</option></select></div>
    </div>
    ${area('sw-A', 'Kasus A: pemodelan las, tumpuan, dan beban', 'Jelaskan bagaimana las dimodelkan (badan terpisah, kontak), tumpuan, cara memberi gaya tarik, Mesh Control di sekitar las, dan di titik mana kamu membaca von Mises di tengah las dan di ujung las.', 15)}
    ${area('sw-B', 'Kasus B: pemodelan las, tumpuan, dan beban eksentris', 'Jelaskan pemodelan braket, tumpuan, cara memasang beban pada jarak e, Mesh Control di sekitar las, dan bagaimana kamu membedakan las sisi dekat dan sisi jauh dari beban.', 15)}`;

  $('secResult').innerHTML = `
    <h2 style="margin-top:0">4. Hasil dan verifikasi</h2>
    <p>Ukuran elemen disarankan di sekitar las: kasus A <b>${t.sizesA.map((s) => fmt(s, 2)).join(' → ')} mm</b>, kasus B <b>${t.sizesB.map((s) => fmt(s, 2)).join(' → ')} mm</b>. Isi tabel dari yang kasar ke halus, minimal tiga baris.</p>
    <h3>Kasus A</h3>
    <div class="grid two">${num('A-fR', 'Jumlah reaksi tumpuan', 'N')}${num('A-fPl', 'σ arah tarik di pelat, jauh dari las', 'MPa')}</div>
    <div class="tablewrap" id="outFemA"></div>
    ${meshTable('A', [{ id: 'size', ph: 'mm', label: 'Ukuran elemen (mm)' }, { id: 'mid', ph: 'MPa', label: 'von Mises tengah las (MPa)' }, { id: 'end', ph: 'MPa', label: 'von Mises ujung las (MPa)' }])}
    <p id="msgA1" role="status"></p><p id="msgA2" role="status"></p>
    <div class="grid two">
      <svg id="chartA1" class="plot" viewBox="0 0 360 190" role="img" aria-label="Von Mises di tengah las menurut ukuran elemen"></svg>
      <svg id="chartA2" class="plot" viewBox="0 0 360 190" role="img" aria-label="Von Mises di ujung las menurut ukuran elemen"></svg>
    </div>
    <div class="tablewrap" id="sumA"></div>
    <h3 style="margin-top:24px">Kasus B</h3>
    <div class="grid two">${num('B-fR', 'Jumlah reaksi tumpuan', 'N')}</div>
    <div class="tablewrap" id="outFemB"></div>
    ${meshTable('B', [{ id: 'size', ph: 'mm', label: 'Ukuran elemen (mm)' }, { id: 'near', ph: 'MPa', label: 'vM maks las dekat beban (MPa)' }, { id: 'far', ph: 'MPa', label: 'vM maks las jauh (MPa)' }])}
    <p id="msgB1" role="status"></p><p id="msgB2" role="status"></p><p id="msgB3" role="status"></p>
    <div class="grid two">
      <svg id="chartB1" class="plot" viewBox="0 0 360 190" role="img" aria-label="Von Mises maksimum di las sisi dekat beban"></svg>
      <svg id="chartB2" class="plot" viewBox="0 0 360 190" role="img" aria-label="Von Mises maksimum di las sisi jauh"></svg>
    </div>
    <div class="tablewrap" id="sumB"></div>`;

  $('secAnalysis').innerHTML = `
    <h2 style="margin-top:0">5. Analisis</h2>
    ${area('an-A1', '1. Kasus A: tegangan nominal dan tegangan di tengah las', 'Bandingkan tegangan nominal di throat (hitungan tangan) dengan von Mises di tengah las pada FEM. Berapa rasionya, dan mengapa tegangan di tengah las yang panjang bisa lebih kecil dari rata-rata?', 40)}
    ${area('an-A2', '2. Kasus A: tegangan di ujung atau kaki las', 'Mengapa tegangan di ujung atau kaki las berubah (atau tidak) saat mesh dihaluskan? Mengapa angka itu tidak boleh dipakai langsung untuk menilai apakah las cukup kuat?', 40)}
    ${area('an-A3', '3. Kasus A: beban pada pemanfaatan 100%', 'Bila beban dinaikkan sampai pemanfaatan las 100%, berapa tegangan geser nominal di throat, dan apa hubungannya dengan fvw,d?', 30)}
    ${area('an-B1', '4. Kasus B: las mana yang lebih terbebani', 'Las sisi mana yang lebih terbebani, dan apakah FEM sesuai prediksi hitungan tangan? Apa yang terjadi bila e dijadikan nol?', 40)}
    ${area('an-pm', '5. Pilihan pemodelan las', 'Sebutkan satu pilihan pemodelan (misalnya ujung las tajam atau dibulatkan, kontak bonded) yang akan mengubah hasil, dan bagaimana kamu mengetahuinya.', 40)}
    ${area('an-ks', 'Kesimpulan', '', 30)}`;

  $('secAttach').innerHTML = `
    <h2 style="margin-top:0">6. Lampiran gambar</h2>
    <p class="noprint">Tempelkan tangkapan layar model las, mesh di sekitar las, kontur von Mises tiap tingkat mesh, dan lokasi pembacaan nilai (Probe). Gambar tidak ikut tersimpan otomatis, jadi tambahkan sebelum mencetak.</p>
    <input class="noprint" id="files" type="file" accept="image/*" multiple>
    <div id="figs"></div>`;

  const ck = (n, text) => `<label class="check"><input type="checkbox" data-f="ck-${n}"> ${text}</label>`;
  $('secCheck').innerHTML = `
    <h2 style="margin-top:0">Pernyataan sebelum mencetak</h2>
    ${ck(1, 'Langkah hitungan tangan saya tulis sendiri.')}
    ${ck(2, 'Angka SolidWorks berasal dari model yang saya buat sendiri.')}
    ${ck(3, 'Lampiran memuat model las, mesh, kontur tegangan tiap tingkat mesh, dan lokasi pembacaan nilai.')}
    ${ck(4, 'Saya memahami isi laporan ini dan bisa menjelaskannya bila ditanya.')}`;
}

/* ---------- Perhitungan turunan ---------- */
const rowsOf = (tag, c) => [1, 2, 3, 4, 5].map((i) => ({ size: fields[`${tag}-m${i}-size`], value: fields[`${tag}-m${i}-${c}`] }));
const finest = (rows) => { const s = cleanSeries(rows); return s.length ? s[s.length - 1] : null; };
const tdBadge = (v, j, d) => (j.status === 'kosong' ? '–' : badge(v, j, d));

function checkTable(items, outId, head) {
  const rows = items.map((sp) => {
    const v = parseNum(fields[sp.f]);
    const j = judgeP4(v, sp.key, sp.tol, sp.kind || 'hand');
    return `<tr><td>${sp.name}</td><td><b>${fmt(sp.key, sp.d)}</b></td><td>${tdBadge(v, j, sp.d)}</td></tr>${j.msg && j.status !== 'ok' && j.status !== 'kosong' ? `<tr class="hint"><td></td><td colspan="2">${j.msg}</td></tr>` : ''}`;
  }).join('');
  $(outId).innerHTML = `<table class="map"><thead><tr><th>${head[0]}</th><th>${head[1]}</th><th>${head[2]}</th></tr></thead><tbody>${rows}</tbody></table>`;
}

function update() {
  const A = task.A; const B = task.B; const kA = A.key; const kB = B.key;

  checkTable([
    { name: 'Throat a (mm)', key: kA.a, f: 'A-ha', tol: 1, d: 3 },
    { name: 'Kapasitas dua las (kN)', key: kA.capKN, f: 'A-hcap', tol: 1, d: 1 },
    { name: 'Pemanfaatan F / kapasitas (%)', key: kA.util * 100, f: 'A-hutil', tol: 2, d: 1 },
    { name: 'τ nominal di throat (MPa)', key: kA.tauNom, f: 'A-htau', tol: 2, d: 1 },
    { name: 'Von Mises nominal √3·τ (MPa)', key: kA.vmNom, f: 'A-hvm', tol: 2, d: 1 },
    { name: 'σ nominal di pelat F/(b·t) (MPa)', key: kA.sigmaPlate, f: 'A-hpl', tol: 1, d: 1 },
  ], 'outHandA', ['Besaran', 'Kunci', 'Hitunganmu (selisih)']);
  checkTable([
    { name: 'J (mm³)', key: kB.J, f: 'B-hJ', tol: 1, d: 0 },
    { name: 'Geser langsung P/(2l) (N/mm)', key: kB.direct, f: 'B-hdir', tol: 1, d: 1 },
    { name: 'fmaks di sudut sisi beban (N/mm)', key: kB.fmax, f: 'B-hfmax', tol: 2, d: 1 },
    { name: 'Leg perlu z (mm)', key: kB.zReq, f: 'B-hz', tol: 2, d: 2 },
    { name: `Pemanfaatan leg ${fmt(B.z, 1)} mm (%)`, key: kB.util * 100, f: 'B-hutil', tol: 2, d: 1 },
    { name: 'Rasio gaya las dekat / jauh', key: kB.ratioNearFar, f: 'B-hratio', tol: 3, d: 2 },
  ], 'outHandB', ['Besaran', 'Kunci', 'Hitunganmu (selisih)']);

  checkTable([
    { name: 'Jumlah reaksi tumpuan (N) = F', key: A.F * 1000, f: 'A-fR', tol: 1, d: 0, kind: 'react' },
    { name: 'σ arah tarik di pelat, jauh dari las (MPa)', key: kA.sigmaPlate, f: 'A-fPl', tol: 5, d: 1, kind: 'plate' },
  ], 'outFemA', ['Pemeriksaan model', 'Kunci (statika)', 'FEM-mu (selisih)']);
  checkTable([{ name: 'Jumlah reaksi tumpuan (N) = P', key: B.P, f: 'B-fR', tol: 1, d: 0, kind: 'react' }], 'outFemB', ['Pemeriksaan model', 'Kunci (statika)', 'FEM-mu (selisih)']);

  // kasus A
  const rMid = rowsOf('A', 'mid'); const rEnd = rowsOf('A', 'end');
  const aMid = assessMid(rMid); const aEnd = assessEnd(rEnd);
  const fMid = finest(rMid); const fEnd = finest(rEnd);
  const band = fMid ? bandCheck(fMid.value, kA.vmNom) : { status: 'kosong' };
  $('msgA1').innerHTML = midText(aMid, band, kA.vmNom);
  $('msgA2').innerHTML = endText(aEnd, 'Von Mises di ujung atau kaki las');
  for (let i = 1; i <= 5; i++) {
    const v = parseNum(fields[`A-m${i}-mid`]);
    $(`A-m${i}-diff`).textContent = v > 0 ? `${fmt(v / kA.vmNom, 2)} × nominal` : '–';
  }
  chart('chartA1', cleanSeries(rMid), kA.vmNom, 'MPa', 'von Mises di tengah las', null, 'nominal');
  chart('chartA2', cleanSeries(rEnd), null, 'MPa', 'von Mises di ujung atau kaki las');
  const polaTxt = { singular: 'naik terus (singular)', konvergen: 'stabil', 'tidak-jelas': 'belum jelas', kurang: 'data kurang' };
  $('sumA').innerHTML = `<table class="map"><thead><tr><th>Ringkasan kasus A</th><th>Hitungan tangan</th><th>FEM, mesh terhalus${fMid ? ` (${fmt(fMid.size, 2)} mm)` : ''}</th><th>Pola</th></tr></thead><tbody>
    <tr><td>Von Mises di tengah las (MPa)</td><td><b>${fmt(kA.vmNom, 1)}</b> (nominal)</td><td>${fMid ? `${fmt(fMid.value, 1)} (${fmt(band.ratio, 2)} × nominal)` : '–'}</td><td>${polaTxt[aMid.status]}</td></tr>
    <tr><td>Von Mises di ujung las (MPa)</td><td>tidak ada kunci</td><td>${fEnd ? `${fmt(fEnd.value, 1)}${aEnd.total ? ` (×${fmt(aEnd.total, 2)} dari mesh terkasar)` : ''}` : '–'}</td><td>${polaTxt[aEnd.status]}</td></tr></tbody></table>`;

  // kasus B
  const rNear = rowsOf('B', 'near'); const rFar = rowsOf('B', 'far');
  const aN = assessEnd(rNear); const aF = assessEnd(rFar);
  $('msgB1').innerHTML = endText(aN, 'Von Mises maksimum di las sisi dekat beban');
  $('msgB2').innerHTML = endText(aF, 'Von Mises maksimum di las sisi jauh');
  const nN = finest(rNear); const nF = finest(rFar);
  let ratio = null;
  if (nN && nF && nN.size === nF.size) {
    ratio = nN.value / nF.value;
    $('msgB3').innerHTML = ratio > 1
      ? span('good', `<b>Las sisi dekat beban lebih terbebani</b> pada mesh terhalus: rasio ${fmt(ratio, 2)}. Sesuai prediksi hitungan tangan (rasio gaya las ${fmt(kB.ratioNearFar, 2)}).`)
      : span('warn', `<b>Rasio dekat / jauh = ${fmt(ratio, 2)}, tidak lebih dari 1.</b> Hitungan tangan memprediksi las sisi dekat beban lebih terbebani (rasio ${fmt(kB.ratioNearFar, 2)}). Cek arah beban dan di sisi mana eksentrisitasnya.`);
  } else $('msgB3').innerHTML = span('mute', 'Isi kedua kolom pada ukuran elemen yang sama untuk membandingkan sisi dekat dan jauh.');
  for (let i = 1; i <= 5; i++) {
    const a = parseNum(fields[`B-m${i}-near`]); const b = parseNum(fields[`B-m${i}-far`]);
    $(`B-m${i}-diff`).textContent = a > 0 && b > 0 ? fmt(a / b, 2) : '–';
  }
  chart('chartB1', cleanSeries(rNear), null, 'MPa', 'von Mises maks, las dekat beban');
  chart('chartB2', cleanSeries(rFar), null, 'MPa', 'von Mises maks, las jauh dari beban');
  $('sumB').innerHTML = `<table class="map"><thead><tr><th>Ringkasan kasus B</th><th>Hitungan tangan</th><th>FEM, mesh terhalus</th><th>Pola</th></tr></thead><tbody>
    <tr><td>Las sisi dekat beban, vM maksimum (MPa)</td><td>fmaks = <b>${fmt(kB.fmax, 0)}</b> N/mm</td><td>${nN ? fmt(nN.value, 1) : '–'}</td><td>${polaTxt[aN.status]}</td></tr>
    <tr><td>Las sisi jauh, vM maksimum (MPa)</td><td>f jauh = <b>${fmt(kB.fFar, 0)}</b> N/mm</td><td>${nF ? fmt(nF.value, 1) : '–'}</td><td>${polaTxt[aF.status]}</td></tr>
    <tr><td>Rasio dekat / jauh</td><td><b>${fmt(kB.ratioNearFar, 2)}</b></td><td>${ratio ? fmt(ratio, 2) : '–'}</td><td>${ratio ? (ratio > 1 ? 'sesuai arah prediksi' : 'tidak sesuai arah prediksi') : '–'}</td></tr></tbody></table>`;

  updateCounters();
  updateProgress();
}

const REQUIRED = [
  { name: 'nama', label: 'Nama' }, { name: 'kelas', label: 'Kelas' }, { name: 'tanggal', label: 'Tanggal praktikum' },
  { name: 'hand-A', label: 'Langkah hitung kasus A', minWords: 25 }, { name: 'hand-B', label: 'Langkah hitung kasus B', minWords: 25 },
  ...['A-ha', 'A-hcap', 'A-hutil', 'A-htau', 'A-hvm', 'A-hpl'].map((n) => ({ name: n, label: `Hitungan kasus A: ${n.slice(3)}`, number: true })),
  ...['B-hJ', 'B-hdir', 'B-hfmax', 'B-hz', 'B-hutil', 'B-hratio'].map((n) => ({ name: n, label: `Hitungan kasus B: ${n.slice(3)}`, number: true })),
  { name: 'sw-versi', label: 'Versi SolidWorks' }, { name: 'sw-material', label: 'Material dan E' }, { name: 'sw-mesh', label: 'Jenis mesh' },
  { name: 'sw-kualitas', label: 'Kualitas elemen' }, { name: 'sw-ujung', label: 'Ujung atau kaki las pada model' },
  { name: 'sw-A', label: 'Set-up kasus A', minWords: 15 }, { name: 'sw-B', label: 'Set-up kasus B', minWords: 15 },
  { name: 'A-fR', label: 'Reaksi kasus A', number: true }, { name: 'A-fPl', label: 'σ pelat kasus A', number: true }, { name: 'B-fR', label: 'Reaksi kasus B', number: true },
  { name: 'an-A1', label: 'Analisis 1', minWords: 40 }, { name: 'an-A2', label: 'Analisis 2', minWords: 40 }, { name: 'an-A3', label: 'Analisis 3', minWords: 30 },
  { name: 'an-B1', label: 'Analisis 4', minWords: 40 }, { name: 'an-pm', label: 'Analisis 5', minWords: 40 }, { name: 'an-ks', label: 'Kesimpulan', minWords: 30 },
  { name: 'ck-1', label: 'Pernyataan 1', checkbox: true }, { name: 'ck-2', label: 'Pernyataan 2', checkbox: true },
  { name: 'ck-3', label: 'Pernyataan 3', checkbox: true }, { name: 'ck-4', label: 'Pernyataan 4', checkbox: true },
];

function updateProgress() {
  const missing = missingItems(fields, REQUIRED);
  let total = REQUIRED.length + 2;
  if (cleanSeries(rowsOf('A', 'mid')).length < 3) missing.push('Tabel mesh kasus A (minimal 3 baris, kolom tengah las)');
  if (cleanSeries(rowsOf('B', 'near')).length < 3) missing.push('Tabel mesh kasus B (minimal 3 baris, kolom las dekat beban)');
  const done = total - missing.length;
  $('progress').innerHTML = `<b>Kelengkapan: ${done} dari ${total} bagian.</b>
    ${imported ? '<p class="note" style="margin:6px 0">Angka diambil dari lembar tugas P4 yang sudah kamu isi. Periksa dan ubah bila perlu.</p>' : ''}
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

/* ---------- Pengikatan, penyimpanan, dan impor dari lembar tugas ---------- */
const IMPORT_KEYS = /^(A-h|B-h|A-f|B-f|A-m\d-|B-m\d-)/;
function importFromSheet(nim) {
  // hanya bila laporan ini belum pernah diisi; isian angka (hitungan, pemeriksaan model, tabel mesh) disalin dari lembar tugas
  let src = {};
  try { src = JSON.parse(safe.get(`dkp:p4:${nim}`) || '{}'); } catch (_) { src = {}; }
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
  task = generateP4(nim);
  storeKey = `dkp:lap-p4:${nim}`;
  const saved = safe.get(storeKey);
  imported = false;
  if (saved) { try { fields = JSON.parse(saved); } catch (_) { fields = {}; } } else {
    fields = importFromSheet(nim);
    imported = Object.keys(fields).length > 0;
    if (imported) safe.set(storeKey, JSON.stringify(fields));
  }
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
