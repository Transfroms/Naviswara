const LS = 'wt-airports';
let cache;
// Hanya bandara ber-kode IATA, tanpa duplikat; kota kosong diisi nama bandara.
const clean = list => {
  const seen = new Set();
  return Array.isArray(list)
    ? list.filter(a => a && a.i && !seen.has(a.i) && seen.add(a.i)).map(a => ({ ...a, m: a.m || a.n }))
    : [];
};

// Sumber data: data/airports.js, lalu hasil impor di browser, lalu fetch (Live Server).
async function loadAirports() {
  if (cache) return cache;
  let raw = window.AIRPORTS;
  if (!raw) try { raw = JSON.parse(localStorage.getItem(LS)); } catch { /* kosong */ }
  if (!raw) try { raw = await (await fetch('data/airports.json')).json(); } catch { /* kosong */ }
  if (!raw) throw new Error('NODATA');
  return cache = clean(raw);
}

// Impor manual: pilih file airports.json / airports.js; disimpan di browser (tanpa server).
async function importAirports(file) {
  try {
    const t = await file.text(), list = clean(JSON.parse(t.slice(t.indexOf('['), t.lastIndexOf(']') + 1)));
    if (!list.length) throw new Error('tidak ada bandara ber-kode IATA di file ini');
    localStorage.setItem(LS, JSON.stringify(list));
    location.reload();
  } catch (e) { alert('File tidak bisa dipakai: ' + e.message); }
}

const ccName = cc => new Intl.DisplayNames(['id'], { type: 'region' }).of(cc);
const flag = cc => [...cc].map(c => String.fromCodePoint(127397 + c.charCodeAt())).join('');
const byCountry = (list, cc) => list.filter(a => a.cc === cc);

function straightRoute(a, b) {
  return [[a.la, a.lo], [b.la, b.lo]];
}

const KEY = 'wt-selection';
const getSel = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
const setSel = (role, iata) => {
  try {
    const selection = { ...getSel(), [role]: iata };
    if (role === 'to' && Array.isArray(window.AIRPORTS)) {
      const airport = window.AIRPORTS.find(item => item.i === iata);
      if (airport) selection.hotelDestination = { country: ccName(airport.cc), city: airport.m };
    }
    localStorage.setItem(KEY, JSON.stringify(selection));
  } catch { /* ignore */ }
};
