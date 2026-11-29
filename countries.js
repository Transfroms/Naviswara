
const NE = 'nvkelso/natural-earth-vector';
const SOURCES = ['data/countries.geojson', `https://raw.githubusercontent.com/${NE}/master/geojson/ne_50m_admin_0_countries.geojson`, `https://cdn.jsdelivr.net/gh/${NE}@master/geojson/ne_50m_admin_0_countries.geojson`];
const CONTINENTS = { AS: 'Asia', EU: 'Eropa', NA: 'Amerika Utara', SA: 'Amerika Selatan', AF: 'Afrika', OC: 'Oseania', AN: 'Antarktika' };
const ALIAS = { France: 'FR', Norway: 'NO', Kosovo: 'XK' }; // fitur GeoJSON yang kode ISO-nya -99

async function loadCountries() {
  for (const url of SOURCES) {
    try { const r = await fetch(url); if (r.ok) return await r.json(); } catch { /* try next */ }
  }
  throw new Error('GeoJSON negara tidak ditemukan');
}

let rev;
function ccOf(f, ccs) {
  const p = f.properties, c = [p.ISO_A2_EH, p.ISO_A2, p.iso_a2, p['ISO3166-1-Alpha-2']].find(x => x && x.length === 2);
  if (c) return c;
  rev ??= Object.fromEntries(ccs.map(k => [new Intl.DisplayNames(['en'], { type: 'region' }).of(k), k]));
  const n = p.ADMIN || p.name || p.NAME;
  return rev[n] || ALIAS[n];
}
const nameOf = f => f.properties.ADMIN || f.properties.name || f.properties.NAME || '';

async function initExplore() {
  const air = await loadAirports(), box = document.getElementById('list'), q = document.getElementById('q');
  const count = {}, cont = {};
  air.forEach(a => { count[a.cc] = (count[a.cc] || 0) + 1; cont[a.cc] ||= CONTINENTS[a.k] || 'Lainnya'; });
  const ccs = Object.keys(count).sort((x, y) => ccName(x).localeCompare(ccName(y), 'id'));
  const groups = [...new Set(ccs.map(c => cont[c]))].sort();
  const draw = () => {
    const t = q.value.toLowerCase();
    box.innerHTML = groups.map(k => {
      const rows = ccs.filter(c => cont[c] === k && ccName(c).toLowerCase().includes(t));
      return rows.length ? `<h2>${k}</h2><div class="grid">${rows.map(c => `<div class="card"><div class="flag">${flag(c)}</div><h3>${ccName(c)}</h3><p>${count[c]} bandara</p><a class="btn" href="index.html?country=${c}">Explore Country</a></div>`).join('')}</div>` : '';
    }).join('') || '<p class="empty">Negara tidak ditemukan. Coba kata kunci lain.</p>';
  };
  q.oninput = draw; draw();
}
