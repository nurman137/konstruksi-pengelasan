// Pembantu antarmuka bersama.

export const $ = (id) => document.getElementById(id);

export const fmt = (x, d = 2) =>
  Number(x).toLocaleString('id-ID', { minimumFractionDigits: d, maximumFractionDigits: d });

/** Kuis pilihan ganda kecil dengan umpan balik.
 *  items: [{ q, options: [..], answer: index, why }] */
export function mountQuiz(el, items) {
  el.innerHTML = '';
  items.forEach((it, qi) => {
    const box = document.createElement('div');
    box.className = 'quiz-item';
    const h = document.createElement('p');
    h.className = 'quiz-q';
    h.textContent = `${qi + 1}. ${it.q}`;
    box.appendChild(h);
    const fb = document.createElement('p');
    fb.className = 'quiz-fb';
    fb.setAttribute('role', 'status');
    const opts = document.createElement('div');
    opts.className = 'quiz-opts';
    it.options.forEach((txt, oi) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'btn-opt';
      b.textContent = txt;
      b.addEventListener('click', () => {
        const ok = oi === it.answer;
        opts.querySelectorAll('button').forEach((x) => x.classList.remove('right', 'wrong'));
        b.classList.add(ok ? 'right' : 'wrong');
        fb.textContent = (ok ? 'Benar. ' : 'Belum tepat. ') + it.why;
        fb.className = 'quiz-fb ' + (ok ? 'right' : 'wrong');
      });
      opts.appendChild(b);
    });
    box.appendChild(opts);
    box.appendChild(fb);
    el.appendChild(box);
  });
}

/** Simpan status selesai modul di perangkat (opsional, aman jika localStorage diblokir). */
export function markDone(key) {
  try { localStorage.setItem('dkp:' + key, '1'); } catch (_) { /* abaikan */ }
}
export function isDone(key) {
  try { return localStorage.getItem('dkp:' + key) === '1'; } catch (_) { return false; }
}
