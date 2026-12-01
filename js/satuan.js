import { CATEGORIES, CONSISTENT_SETS, convert } from './units.js';
import { $, mountQuiz } from './ui.js';

$('setTable').innerHTML = `
  <thead><tr><th>Gaya</th><th>Panjang</th><th>Tegangan hasilnya</th><th>Catatan</th></tr></thead>
  <tbody>${CONSISTENT_SETS.map((s) => `<tr><td>${s.force}</td><td>${s.length}</td><td>${s.stress}</td><td>${s.note}</td></tr>`).join('')}</tbody>`;

const cat = $('cat');
const from = $('from');
const to = $('to');
cat.innerHTML = Object.entries(CATEGORIES).map(([k, c]) => `<option value="${k}">${c.label}</option>`).join('');

function fillUnits() {
  const units = Object.keys(CATEGORIES[cat.value].units);
  const opt = units.map((u) => `<option value="${u}">${u}</option>`).join('');
  from.innerHTML = opt;
  to.innerHTML = opt;
  to.selectedIndex = Math.min(1, units.length - 1);
  calc();
}

function format(x) {
  if (!Number.isFinite(x)) return '–';
  const abs = Math.abs(x);
  if (abs !== 0 && (abs >= 1e9 || abs < 1e-4)) return x.toExponential(3).replace('.', ',');
  return x.toLocaleString('id-ID', { maximumFractionDigits: 6 });
}

function calc() {
  const v = parseFloat(String($('val').value).replace(',', '.'));
  const r = convert(v, cat.value, from.value, to.value);
  $('res').textContent = format(r);
  $('resu').textContent = to.value;
}

function sigma() {
  const W = (50 * 100 ** 2) / 6; // mm³
  const raw = $('mUnit').value === 'kNm' ? 12.5 : 12.5e6;
  const s = raw / W;
  $('sigRes').textContent = `${s.toLocaleString('id-ID', { maximumFractionDigits: s < 0.01 ? 6 : 2 })} MPa`;
  $('sigNote').textContent = $('mUnit').value === 'kNm'
    ? 'Tidak masuk akal: terlalu kecil. M dalam kN·m dibagi W dalam mm³ itu satuannya tidak cocok.'
    : 'Masuk akal: sekitar 150 MPa, di bawah luluh baja S355 (355 MPa). N·mm dibagi mm³ menghasilkan N/mm² = MPa.';
}

cat.addEventListener('change', fillUnits);
[from, to, $('val')].forEach((e) => e.addEventListener('input', calc));
$('mUnit').addEventListener('change', sigma);
fillUnits();
sigma();

mountQuiz($('quiz'), [
  {
    q: 'Tegangan luluh baja struktural S355 kira-kira...',
    options: ['355 Pa', '355 MPa', '355 GPa'],
    answer: 1,
    why: 'Angka "355" pada S355 adalah tegangan luluh minimum dalam MPa. Baja kuat di orde ratusan MPa, bukan Pa (terlalu kecil) atau GPa (itu modulus elastisitasnya).',
  },
  {
    q: 'Modulus elastisitas baja kira-kira 210.000 MPa. Sama dengan berapa GPa?',
    options: ['210 GPa', '2,1 GPa', '210.000 GPa'],
    answer: 0,
    why: '1 GPa = 1000 MPa, jadi 210.000 MPa = 210 GPa.',
  },
  {
    q: 'Balok menerima momen 8 kN·m. Dalam N·mm angkanya...',
    options: ['8.000', '800.000', '8.000.000'],
    answer: 2,
    why: '1 kN·m = 1000 N × 1000 mm = 1.000.000 N·mm, jadi 8 kN·m = 8.000.000 N·mm.',
  },
  {
    q: 'Gaya 20.000 N bekerja pada penampang 200 mm². Tegangan rata-ratanya...',
    options: ['100 MPa', '10 MPa', '4.000.000 MPa'],
    answer: 0,
    why: 'σ = F/A = 20.000 N / 200 mm² = 100 N/mm² = 100 MPa.',
  },
]);
