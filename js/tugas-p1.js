import { generateP1, judge, normalizeNim } from './tugas.js';
import { $, fmt } from './ui.js';

const nimInput = $('nim');
const KEY_STORE = 'dkp:nim';

function numberField(id, label, unit) {
  return `<div class="ctl"><label for="${id}">${label} <output>${unit}</output></label>
    <input id="${id}" type="text" inputmode="decimal" autocomplete="off" placeholder="angka"></div>`;
}

function parse(v) {
  return parseFloat(String(v).replace(',', '.'));
}

const ICON = { ok: '✓', salah: '✗', periksa: '!', kosong: '' };

function mountCheck(host, label, c) {
  const k = c.key;
  const id = (s) => `${c.tag}-${s}`;
  host.innerHTML = `
    <h3>${label}</h3>
    <div class="grid two">
      <div>
        <p><b>Hitungan tangan</b></p>
        ${numberField(id('hR'), 'Reaksi tumpuan', 'N')}
        ${numberField(id('hS'), 'Tegangan lentur maks σ', 'MPa')}
        ${numberField(id('hD'), 'Lendutan maks δ', 'mm')}
      </div>
      <div>
        <p><b>Hasil SolidWorks</b></p>
        ${numberField(id('sR'), 'Reaksi tumpuan', 'N')}
        ${numberField(id('sS'), 'Tegangan lentur maks σ', 'MPa')}
        ${numberField(id('sD'), 'Lendutan maks δ', 'mm')}
      </div>
    </div>
    <div id="${id('out')}"></div>`;

  const specs = [
    { name: 'Reaksi tumpuan', key: k.R, unit: 'N', tol: 1, kind: 'R', h: id('hR'), s: id('sR'), d: 0 },
    { name: 'Tegangan lentur maks', key: k.sigma, unit: 'MPa', tol: 10, kind: 'sigma', h: id('hS'), s: id('sS'), d: 1 },
    { name: 'Lendutan maks', key: k.delta, unit: 'mm', tol: 5, kind: 'delta', h: id('hD'), s: id('sD'), d: 3 },
  ];

  const render = () => {
    const rows = [];
    let any = false;
    for (const sp of specs) {
      const hv = parse($(sp.h).value);
      const sv = parse($(sp.s).value);
      const jh = judge(hv, sp.key, sp.tol, sp.kind);
      const js = judge(sv, sp.key, sp.tol, sp.kind);
      if (jh.status === 'kosong' && js.status === 'kosong') continue;
      any = true;
      const cell = (v, j) => (j.status === 'kosong' ? '–' : `${fmt(v, sp.d)} <span class="badge ${j.status}">${ICON[j.status]} ${fmt(j.diff, 1)}%</span>`);
      rows.push(`<tr><td>${sp.name} (${sp.unit})</td><td><b>${fmt(sp.key, sp.d)}</b></td><td>${cell(hv, jh)}</td><td>${cell(sv, js)}</td></tr>
        ${jh.msg && jh.status !== 'ok' ? `<tr class="hint"><td></td><td colspan="3">Tangan: ${jh.msg}</td></tr>` : ''}
        ${js.msg && js.status !== 'ok' ? `<tr class="hint"><td></td><td colspan="3">SolidWorks: ${js.msg}</td></tr>` : ''}`);
    }
    $(`${c.tag}-out`).innerHTML = any
      ? `<div class="tablewrap"><table class="map"><thead><tr><th>Besaran</th><th>Kunci</th><th>Tangan (selisih)</th><th>SolidWorks (selisih)</th></tr></thead><tbody>${rows.join('')}</tbody></table></div>
         <p class="note">Toleransi: reaksi 1%, tegangan 10%, lendutan 5%. Selisih kecil bukan berarti cara kerjanya benar. Tunjukkan langkahnya di laporan.</p>`
      : '<p class="note">Isi minimal satu angka untuk melihat perbandingan.</p>';
  };
  host.querySelectorAll('input').forEach((i) => i.addEventListener('input', render));
  render();
}

function show() {
  const nim = normalizeNim(nimInput.value);
  const task = $('task');
  if (nim.length < 4) { task.hidden = true; return; }
  try { localStorage.setItem(KEY_STORE, nim); } catch (_) { /* abaikan */ }
  const t = generateP1(nim);
  task.hidden = false;
  $('nimShow').textContent = nim;

  const row = (name, a, b, unit) => `<tr><td>${name}</td><td>${a}</td><td>${b}</td><td>${unit}</td></tr>`;
  $('dataTable').innerHTML = `
    <thead><tr><th>Data</th><th>Kasus A: beban titik</th><th>Kasus B: beban merata</th><th>Satuan</th></tr></thead>
    <tbody>
      ${row('Lebar b', t.A.b, t.B.b, 'mm')}
      ${row('Tinggi h', t.A.h, t.B.h, 'mm')}
      ${row('Bentang L', fmt(t.A.L, 0), fmt(t.B.L, 0), 'mm')}
      ${row('Beban', `P = ${fmt(t.A.load, 0)}`, `w = ${fmt(t.B.load, 0)}`, 'N (kasus A), N/mm (kasus B)')}
      ${row('Modulus E', fmt(t.E, 0), fmt(t.E, 0), 'MPa')}
    </tbody>`;

  mountCheck($('checkA'), 'Kasus A: beban titik di tengah bentang', { tag: 'A', key: t.A.key });
  mountCheck($('checkB'), 'Kasus B: beban merata', { tag: 'B', key: t.B.key });
}

nimInput.addEventListener('input', show);
$('printBtn').addEventListener('click', () => window.print());
try { nimInput.value = localStorage.getItem(KEY_STORE) || ''; } catch (_) { /* abaikan */ }
show();
