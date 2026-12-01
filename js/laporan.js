// Logika pendukung templat laporan. Fungsi murni, tanpa DOM.

export const parseNum = (v) => parseFloat(String(v ?? '').replace(',', '.'));

export function wordCount(s) {
  const t = String(s ?? '').trim();
  return t ? t.split(/\s+/).length : 0;
}

/** Baris uji mesh: [{size, delta, sigma}] (teks atau angka). Hasil: baris valid urut dari kasar ke halus,
 *  dengan selisih terhadap kunci (%). */
export function meshTable(rows, key) {
  return rows
    .map((r) => ({ size: parseNum(r.size), delta: parseNum(r.delta), sigma: parseNum(r.sigma) }))
    .filter((r) => r.size > 0 && (r.delta > 0 || r.sigma > 0))
    .sort((a, b) => b.size - a.size)
    .map((r) => ({
      ...r,
      dDelta: r.delta > 0 ? ((r.delta - key.delta) / key.delta) * 100 : null,
      dSigma: r.sigma > 0 ? ((r.sigma - key.sigma) / key.sigma) * 100 : null,
    }));
}

/** Status konvergensi berdasarkan perubahan dua mesh terhalus. tol dalam persen. */
export function convergence(table, tolPct = 2) {
  const d = table.filter((r) => r.delta > 0);
  if (d.length < 3) return { status: 'kurang', n: d.length, change: null };
  const a = d[d.length - 2].delta;
  const b = d[d.length - 1].delta;
  const change = (Math.abs(b - a) / b) * 100;
  return { status: change <= tolPct ? 'konvergen' : 'belum', n: d.length, change };
}

/** Daftar bagian yang belum terisi. fields: objek nama→nilai. required: [{name, label, minWords?}] */
export function missingItems(fields, required) {
  const out = [];
  for (const r of required) {
    const v = fields[r.name];
    if (r.checkbox) {
      if (!v) out.push(r.label);
    } else if (r.minWords) {
      if (wordCount(v) < r.minWords) out.push(`${r.label} (min. ${r.minWords} kata)`);
    } else if (r.number) {
      if (!(parseNum(v) > 0)) out.push(r.label);
    } else if (!String(v ?? '').trim()) {
      out.push(r.label);
    }
  }
  return out;
}
