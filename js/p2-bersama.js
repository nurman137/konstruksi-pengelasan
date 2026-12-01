// Bagian tampilan yang dipakai bersama oleh lembar tugas P2 dan templat laporan P2.
import { $, fmt } from './ui.js';

const NS = 'http://www.w3.org/2000/svg';
const el = (name, attrs = {}) => {
  const e = document.createElementNS(NS, name);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  return e;
};

/* ---------- Grafik ---------- */
export function chart(svgId, series, key, unit, title, bandPct, keyLabel = 'kunci') {
  const svg = $(svgId);
  svg.innerHTML = '';
  const L = 46; const R = 346; const T = 22; const B = 150;
  const t = el('text', { x: (L + R) / 2, y: 12, 'text-anchor': 'middle', class: 'muted' });
  t.textContent = title;
  svg.appendChild(t);
  const vals = series.map((s) => s.value).concat(key ? [key] : []);
  if (!vals.length) return;
  const ymax = Math.max(...vals) * 1.18;
  const y = (v) => B - (v / ymax) * (B - T);
  const txt = (x, yy, s, anchor = 'start') => { const e = el('text', { x, y: yy, 'text-anchor': anchor, class: 'muted' }); e.textContent = s; svg.appendChild(e); };
  svg.appendChild(el('line', { x1: L, x2: L, y1: T, y2: B, class: 'axis' }));
  svg.appendChild(el('line', { x1: L, x2: R, y1: B, y2: B, class: 'axis' }));
  for (let i = 0; i <= 3; i++) { const v = (ymax * i) / 3; txt(L - 4, y(v) + 4, fmt(v, v < 10 ? 1 : 0), 'end'); }
  txt(4, (T + B) / 2, unit);
  if (key) {
    if (bandPct) svg.appendChild(el('rect', { x: L, y: y(key * (1 + bandPct / 100)), width: R - L, height: y(key * (1 - bandPct / 100)) - y(key * (1 + bandPct / 100)), fill: 'var(--good)', opacity: 0.13 }));
    svg.appendChild(el('line', { x1: L, x2: R, y1: y(key), y2: y(key), stroke: 'var(--good)', 'stroke-width': 1.8, 'stroke-dasharray': '6 4' }));
    txt(R, y(key) - 4, `${keyLabel} ${fmt(key, key < 10 ? 2 : 1)}`, 'end');
  }
  if (!series.length) return;
  const x = (i) => (series.length === 1 ? (L + R) / 2 : L + 20 + (i * (R - L - 40)) / (series.length - 1));
  svg.appendChild(el('polyline', { points: series.map((s, i) => `${x(i)},${y(s.value)}`).join(' '), fill: 'none', stroke: 'var(--accent)', 'stroke-width': 2 }));
  series.forEach((s, i) => {
    svg.appendChild(el('circle', { cx: x(i), cy: y(s.value), r: 4, fill: 'var(--accent)' }));
    txt(x(i), 166, `${fmt(s.size, 2)}`, 'middle');
  });
  txt(L, 184, 'kasar'); txt(R, 184, 'halus', 'end');
  txt((L + R) / 2, 184, 'ukuran elemen (mm)', 'middle');
}

/* ---------- Teks penilaian ---------- */
export function convergentText(a, label) {
  const col = { konvergen: 'var(--good)', 'stabil-menyimpang': 'var(--bad)', 'dekat-belum-stabil': 'var(--warn)', belum: 'var(--warn)', kurang: 'var(--muted)' }[a.status];
  const t = {
    kurang: `Isi minimal tiga ukuran elemen untuk ${label} (baru ${a.n}).`,
    konvergen: `<b>${label}: konvergen ke kunci.</b> Selisih mesh terhalus ${fmt(a.lastDiff, 1)}% dan perubahan terakhir hanya ${fmt(a.change, 1)}%.`,
    'stabil-menyimpang': `<b>${label}: stabil tetapi menyimpang ${fmt(a.lastDiff, 1)}% dari kunci.</b> Perubahan antar mesh hanya ${fmt(a.change, 1)}%, jadi penyebabnya bukan mesh. Periksa model: dimensi, tumpuan, beban, atau titik baca.`,
    'dekat-belum-stabil': `<b>${label}: dekat kunci (${fmt(a.lastDiff, 1)}%) tetapi masih berubah ${fmt(a.change, 1)}%.</b> Perhalus satu tingkat lagi untuk memastikan.`,
    belum: `<b>${label}: belum konvergen.</b> Masih berubah ${fmt(a.change, 1)}% antara dua mesh terhalus. Perhalus lagi.`,
  }[a.status];
  return `<span style="color:${col}">${t}</span>`;
}
export function singularText(a) {
  if (a.status === 'kurang') return `<span style="color:var(--muted)">Isi minimal tiga ukuran elemen untuk von Mises maksimum (baru ${a.n}).</span>`;
  if (a.status === 'singular') return `<span style="color:var(--bad)"><b>Von Mises maksimum: naik terus.</b> Dari mesh kasar ke halus bertambah ${fmt(a.total, 2)} kali dan tidak menuju batas. Ini tanda singularitas: jangan pakai angka ini untuk menilai kegagalan.</span>`;
  if (a.status === 'konvergen') return '<span style="color:var(--warn)"><b>Von Mises maksimum tampak stabil.</b> Pastikan beban benar-benar diterapkan pada satu titik atau garis kecil. Jika diterapkan pada muka yang lebar, singularitasnya hilang. Coba perkecil area beban.</span>';
  return '<span style="color:var(--warn)"><b>Pola von Mises maksimum belum jelas.</b> Naik-turun antar mesh bisa berarti mesh belum seragam di sekitar titik beban. Perhalus daerah itu secara konsisten.</span>';
}

export const ICON = { ok: '✓', salah: '✗', periksa: '!', kosong: '' };
export const badge = (v, j, d) => (j.status === 'kosong' ? '–' : `${fmt(v, d)} <span class="badge ${j.status}">${ICON[j.status]} ${fmt(j.diff, 1)}%</span>`);

