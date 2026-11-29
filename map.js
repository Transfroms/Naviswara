
// CARTO sekarang mewajibkan API key (gratis: carto.com/basemaps/apikey). Isi di sini kalau sudah punya.
// Kalau kosong, dipakai peta jalan Esri yang tidak memerlukan key.
const CARTO_KEY = '';
const TILE = CARTO_KEY
  ? { url: `https://basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}.png?key=${CARTO_KEY}`, attr: '© OpenStreetMap © CARTO' }
  : { url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}', attr: 'Tiles © Esri' };
const PASTEL = ['#FFE3B3', '#CDEFD9', '#D9E6FF', '#FAD4E4', '#E6DDF8', '#FFF3B0'];
const HOME = [[20, 10], 2];

function makeMap(id) {
  const m = L.map(id, { worldCopyJump: true, minZoom: 2 }).setView(...HOME);
  L.tileLayer(TILE.url, { attribution: TILE.attr, maxZoom: 18 }).addTo(m);
  setTimeout(() => m.invalidateSize(), 300);
  return m;
}

const notice = msg => document.querySelector('.map-wrap').insertAdjacentHTML('beforeend', `<div class="notice">${msg}</div>`);

async function initHome() {
  if (typeof L === 'undefined') throw new Error('Leaflet gagal dimuat dari unpkg.com');
  const map = makeMap('map'), panel = document.getElementById('panel');
  const [air, geo] = await Promise.all([loadAirports(), loadCountries().catch(() => {
    notice('GeoJSON negara gagal dimuat, jadi negara belum bisa diklik. Gunakan kolom pencarian, atau simpan GeoJSON di data/countries.geojson.');
    return { type: 'FeatureCollection', features: [] };
  })]);
  const ccs = [...new Set(air.map(a => a.cc))], byCC = {}, cluster = L.markerClusterGroup({ chunkedLoading: true }).addTo(map);
  let sel;
  document.getElementById('stats').innerHTML = `<span>${ccs.length} negara</span><span>${air.length} bandara</span>`;

  const gj = L.geoJSON(geo, {
    style: f => ({ color: '#fff', weight: 1, fillColor: PASTEL[(ccOf(f, ccs) || 'x').charCodeAt(0) % 6], fillOpacity: .5 }),
    onEachFeature: (f, l) => {
      const cc = ccOf(f, ccs); if (cc) byCC[cc] = l;
      l.bindTooltip(nameOf(f), { sticky: true });
      l.on({ mouseover: () => l !== sel && l.setStyle({ fillOpacity: .8 }), mouseout: () => l !== sel && gj.resetStyle(l), click: () => pick(l, cc, nameOf(f)) });
    }
  }).addTo(map);

  const focusAp = a => { map.flyTo([a.la, a.lo], 9); renderPanel(panel, a, () => countryPanel(a.cc)); };

  function countryPanel(cc, nm) {
    const list = cc ? byCountry(air, cc) : [];
    panel.classList.remove('hidden');
    panel.innerHTML = `<div class="card"><h2>${cc ? flag(cc) + ' ' + ccName(cc) : nm}</h2><span class="tag">${list.length} bandara</span>
      ${list.length ? `<ul class="ap">${list.map(a => `<li data-i="${a.i}">${a.i}: ${a.m}</li>`).join('')}</ul>` : '<p class="empty">Belum ada data bandara untuk negara ini. Tambahkan ke data/airports.json.</p>'}</div>`;
    panel.querySelectorAll('li').forEach(li => li.onclick = () => focusAp(air.find(a => a.i === li.dataset.i)));
  }

  function pick(l, cc, nm) {
    if (sel) gj.resetStyle(sel);
    if (!l) { const pts = byCountry(air, cc).map(a => [a.la, a.lo]); if (pts.length) map.flyToBounds(pts, { maxZoom: 6 }); }
    if (l) { sel = l; l.setStyle({ fillColor: '#58C8F5', fillOpacity: .75, weight: 2 }); map.flyToBounds(l.getBounds(), { duration: 1, maxZoom: 6 }); }
    cluster.clearLayers();
    byCountry(air, cc).forEach(a => L.marker([a.la, a.lo], { icon: L.divIcon({ className: '', html: '<div class="pin"></div>', iconSize: [14, 14] }) })
      .bindTooltip(`<b>${a.n}</b><br>${a.i} · ${a.m}, ${ccName(a.cc)}<br>${a.t.replace('_', ' ')}`)
      .on('click', () => focusAp(a)).addTo(cluster));
    countryPanel(cc, nm);
  }

  document.getElementById('reset').onclick = () => {
    if (sel) gj.resetStyle(sel); sel = null; cluster.clearLayers(); panel.classList.add('hidden'); map.flyTo(...HOME);
  };

  const q = document.getElementById('search'), res = document.getElementById('results');
  q.oninput = () => {
    const t = q.value.trim().toLowerCase(); res.innerHTML = ''; if (!t) return;
    const items = [
      ...ccs.filter(c => ccName(c).toLowerCase().includes(t)).map(c => ({ l: `${flag(c)} ${ccName(c)}`, go: () => pick(byCC[c], c, ccName(c)) })),
      ...air.filter(a => [a.n, a.i, a.m].some(s => s.toLowerCase().includes(t))).map(a => ({ l: `✈ ${a.i}: ${a.n}, ${a.m}`, go: () => { pick(byCC[a.cc], a.cc); focusAp(a); } }))
    ].slice(0, 8);
    if (!items.length) res.innerHTML = '<li>Tidak ditemukan. Coba nama kota atau kode IATA.</li>';
    items.forEach(i => { const li = document.createElement('li'); li.textContent = i.l; li.onclick = () => { i.go(); res.innerHTML = ''; q.value = ''; }; res.append(li); });
  };

  const c = new URLSearchParams(location.search).get('country');
  if (c && byCC[c]) pick(byCC[c], c, ccName(c));
}
