// Menghasilkan daftar periksa tinjauan dosen dari tinjauan/butir.json.
// Pemakaian: node tinjauan/buat.mjs md            → menulis tinjauan-dosen.md di akar repo
//            node tinjauan/buat.mjs html <keluar> → menulis halaman interaktif (fragmen untuk artifact) ke <keluar>
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const butir = JSON.parse(readFileSync(join(here, 'butir.json'), 'utf8'));

export function periksaButir(list) {
  const ids = new Set();
  for (const b of list) {
    for (const k of ['id', 'halaman', 'prioritas', 'periksa', 'dimana', 'rujukan']) {
      if (!b[k] || typeof b[k] !== 'string') throw new Error(`Butir ${b.id ?? '?'}: bidang "${k}" kosong`);
    }
    if (!['tinggi', 'sedang', 'rendah'].includes(b.prioritas)) throw new Error(`Butir ${b.id}: prioritas tidak dikenal`);
    if (ids.has(b.id)) throw new Error(`Butir ganda: ${b.id}`);
    ids.add(b.id);
  }
}
periksaButir(butir);

const LABEL = { tinggi: 'Tinggi', sedang: 'Sedang', rendah: 'Rendah' };
const mode = process.argv[2];

if (mode === 'md') {
  const groups = [];
  for (const b of butir) {
    let g = groups.find((x) => x.nama === b.halaman);
    if (!g) { g = { nama: b.halaman, items: [] }; groups.push(g); }
    g.items.push(b);
  }
  const count = (p) => butir.filter((b) => b.prioritas === p).length;
  let out = `# Daftar periksa tinjauan dosen

Dibuat otomatis dari \`tinjauan/butir.json\` (jangan diedit langsung; ubah berkas sumbernya lalu jalankan \`node tinjauan/buat.mjs md\`).

Total **${butir.length} butir**: ${count('tinggi')} prioritas tinggi, ${count('sedang')} sedang, ${count('rendah')} rendah.
Prioritas mengikuti risiko mengajarkan sesuatu yang keliru: **tinggi** berarti angka, rumus, atau langkah yang belum diverifikasi dan langsung dipakai mahasiswa.

Cara memakai: untuk tiap butir tandai **Sesuai** atau **Perlu perbaikan**, dan tulis catatan bila perlu.

`;
  for (const g of groups) {
    out += `## ${g.nama}\n\n`;
    for (const b of g.items) {
      out += `- [ ] **${b.id}** (${LABEL[b.prioritas]}) ${b.periksa}\n  - Di mana: ${b.dimana}\n  - Rujukan: ${b.rujukan}\n`;
    }
    out += '\n';
  }
  writeFileSync(join(here, '..', 'tinjauan-dosen.md'), out.trimEnd() + '\n');
  console.log(`tinjauan-dosen.md ditulis (${butir.length} butir)`);
} else if (mode === 'html') {
  const target = process.argv[3];
  if (!target) throw new Error('Sebutkan berkas keluaran.');
  const tpl = readFileSync(join(here, 'halaman.html'), 'utf8');
  if (!tpl.includes('__BUTIR__')) throw new Error('Templat tidak memuat __BUTIR__');
  // < dipakai-ulang aman di dalam skrip: hindari penutupan tag lewat teks
  const json = JSON.stringify(butir).replace(/</g, '\\u003c');
  writeFileSync(target, tpl.replace('__BUTIR__', json));
  console.log(`halaman ditulis ke ${target}`);
} else {
  console.log('Pemakaian: node tinjauan/buat.mjs md | html <keluar>');
  process.exit(1);
}
