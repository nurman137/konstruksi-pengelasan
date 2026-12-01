// Teks penilaian pola tegangan di las, dipakai bersama oleh lembar tugas P4 dan templat laporan P4.
import { fmt } from './ui.js';

export const col = { good: 'var(--good)', warn: 'var(--warn)', bad: 'var(--bad)', mute: 'var(--muted)' };
export const span = (c, h) => `<span style="color:${col[c]}">${h}</span>`;
export const lastChange = (a) => (a.ratios && a.ratios.length ? Math.abs(a.ratios[a.ratios.length - 1] - 1) * 100 : 0);

export function midText(a, band, nominal) {
  if (a.status === 'kurang') return span('mute', `Isi minimal tiga ukuran elemen untuk von Mises di tengah las (baru ${a.n}).`);
  if (a.status === 'singular') return span('warn', `<b>Von Mises di tengah las: naik terus</b> (×${fmt(a.total, 2)} dari mesh kasar ke halus). Ini tidak biasa untuk titik di tengah las. Cek apakah titik baca benar-benar di tengah panjang las pada bidang throat, bukan dekat ujung atau kaki las.`);
  if (a.status === 'tidak-jelas') return span('warn', '<b>Von Mises di tengah las: pola belum jelas.</b> Naik-turun antar mesh bisa berarti mesh belum seragam di sekitar las atau titik baca bergeser. Baca di titik yang sama pada tiap mesh.');
  const stable = `<b>Von Mises di tengah las: stabil</b> (perubahan terakhir ${fmt(lastChange(a), 1)}%).`;
  if (band.status === 'wajar') return span('good', `${stable} Nilai terhalus ${fmt(band.ratio, 2)} × nominal (${fmt(nominal, 1)} MPa): dalam rentang wajar.`);
  if (band.status === 'rendah') return span('warn', `${stable} Tetapi nilainya hanya ${fmt(band.ratio, 2)} × nominal, di bawah rentang wajar (0,4 sampai 1,3). Cek titik baca (throat, bukan permukaan las), komponen tegangan yang dibaca, dan satuan.`);
  return span('warn', `${stable} Tetapi nilainya ${fmt(band.ratio, 2)} × nominal, di atas rentang wajar (0,4 sampai 1,3). Cek apakah titik baca tidak dekat ujung las, dan apakah beban sesuai.`);
}
export function endText(a, label) {
  if (a.status === 'kurang') return span('mute', `Isi minimal tiga ukuran elemen untuk ${label} (baru ${a.n}).`);
  if (a.status === 'singular') return span('bad', `<b>${label}: naik terus</b> (×${fmt(a.total, 2)}). Ini singularitas pada sudut tajam: angkanya tidak menuju batas dan <b>tidak boleh dipakai untuk menilai kekuatan las</b>. Bandingkan dengan tegangan nominal di throat.`);
  if (a.status === 'konvergen') return span('warn', `<b>${label}: tampak stabil.</b> Tidak lazim pada ujung atau kaki las yang tajam. Mungkin ujung las kamu bulatkan atau mesh belum cukup halus di sana. Coba perhalus satu tingkat lagi, atau jelaskan di laporan pilihan pemodelan yang membuatnya stabil.`);
  return span('warn', `<b>${label}: pola belum jelas.</b> Pastikan mesh di sekitar titik itu diperhalus secara konsisten.`);
}

