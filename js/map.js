
// CARTO sekarang mewajibkan API key (gratis: carto.com/basemaps/apikey). Isi di sini kalau sudah punya.
// Kalau kosong, dipakai peta jalan Esri yang tidak memerlukan key.
const CARTO_KEY = '';
const TILE = CARTO_KEY
  ? { url: `https://basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}.png?key=${CARTO_KEY}`, attr: '© OpenStreetMap © CARTO' }
  : { url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}', attr: 'Tiles © Esri' };
const PASTEL = ['#e9d8bd', '#c4ddcb', '#c9dce6', '#e7cfd0', '#d8d1e8', '#eee0aa', '#c2dcd7', '#e8d0b8'];
const countryColor = cc => {
  const hash = [...(cc || '')].reduce((value, char) => value * 31 + char.charCodeAt(0), 0);
  return PASTEL[Math.abs(hash) % PASTEL.length];
};
const themeColor = name => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
const HOME = [[20, 10], 3];
const WORLD_BOUNDS = [[-85.05112878, -180], [85.05112878, 180]];

function makeMap(id) {
  const m = L.map(id, { minZoom: 2, maxBounds: WORLD_BOUNDS, maxBoundsViscosity: 1 }).setView(...HOME);
  L.tileLayer(TILE.url, {
    attribution: TILE.attr,
    maxZoom: 18,
    noWrap: true,
    bounds: L.latLngBounds(WORLD_BOUNDS)
  }).addTo(m);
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
  const ccs = [...new Set(air.map(a => a.cc))], byCC = {};
  document.dispatchEvent(new CustomEvent('world-traveler:countries-ready', {
    detail: ccs.map(code => ({ code, name: ccName(code), flag: flag(code) }))
  }));
  const cluster = L.markerClusterGroup({
    chunkedLoading: true,
    iconCreateFunction: group => {
      const markers = group.getAllChildMarkers(), cc = markers[0] && markers[0].options.cc;
      return L.divIcon({
        className: 'country-cluster-marker',
        html: `<span class="country-cluster">${flag(cc)}<span class="country-cluster-count">${group.getChildCount()}</span></span>`,
        iconSize: [40, 40],
        iconAnchor: [20, 20]
      });
    }
  }).addTo(map);
  cluster.on('clustermouseover', event => {
    const cities = [...new Set(event.layer.getAllChildMarkers().map(marker => marker.options.city).filter(Boolean))];
    if (!cities.length) return;
    const label = cities.length > 3 ? `${cities.slice(0, 3).join(', ')} + ${cities.length - 3} lainnya` : cities.join(', ');
    event.layer.bindTooltip(label, { direction: 'top', sticky: true }).openTooltip();
  });
  cluster.on('clustermouseout', event => event.layer.closeTooltip());
  let sel;
  const countryStyle = feature => ({ color: '#fff', weight: .8, fillColor: countryColor(ccOf(feature, ccs)), fillOpacity: .52 });

  const gj = L.geoJSON(geo, {
    style: countryStyle,
    onEachFeature: (f, l) => {
      const cc = ccOf(f, ccs); if (cc) byCC[cc] = l;
      l.bindTooltip(nameOf(f), { sticky: true });
      l.on({ mouseover: () => l !== sel && l.setStyle({ fillOpacity: .8 }), mouseout: () => l !== sel && gj.resetStyle(l), click: () => pick(l, cc, nameOf(f)) });
    }
  }).addTo(map);

  const routeLayer = L.layerGroup().addTo(map);
  const routeSelection = { from: null, to: null };
  let routeFrame;
  document.addEventListener('nv-theme-change', () => {
    gj.setStyle(countryStyle);
    if (sel) sel.setStyle({ fillColor: themeColor('--accent') || '#117c86', fillOpacity: .74, weight: 2 });
    drawRoute();
  });
  const drawRoute = () => {
    if (routeFrame) cancelAnimationFrame(routeFrame);
    routeFrame = null;
    routeLayer.clearLayers();
    const mode = document.querySelector('.trip-types [data-trip].selected')?.dataset.trip || 'one';
    const slots = ['from', 'to'];
    if (mode === 'multi') slots.push(...Object.keys(routeSelection)
      .filter(slot => /^to-\d+$/.test(slot))
      .sort((a, b) => Number(a.slice(3)) - Number(b.slice(3))));
    const selected = slots.map(slot => air.find(a => a.i === routeSelection[slot]) || null);
    const routes = [];
    for (let i = 1; i < selected.length; i++) {
      const from = selected[i - 1], to = selected[i];
      if (from && to && from.i !== to.i) routes.push({ from, to, points: straightRoute(from, to) });
    }
    if (!routes.length) return;

    map.flyToBounds(routes.map(route => route.points).flat(), { padding: [40, 40], maxZoom: 5, duration: 1 });
    const drawnAirports = new Set();
    routes.forEach((route, index) => {
      L.polyline(route.points, { color: themeColor('--accent') || '#117c86', weight: 4, dashArray: '10 10', className: 'route-line' }).addTo(routeLayer);
      if (!drawnAirports.has(route.from.i)) {
        L.circleMarker([route.from.la, route.from.lo], { radius: 8, color: '#fff', weight: 3, fillColor: index ? (themeColor('--sky') || '#a5d8d8') : (themeColor('--green') || '#3c9b7d'), fillOpacity: 1 }).bindTooltip(`${route.from.i}: ${route.from.m}`).addTo(routeLayer);
        drawnAirports.add(route.from.i);
      }
      if (!drawnAirports.has(route.to.i)) {
        L.circleMarker([route.to.la, route.to.lo], { radius: 8, color: '#fff', weight: 3, fillColor: themeColor('--orange') || '#e99a6b', fillOpacity: 1 }).bindTooltip(`${route.to.i}: ${route.to.m}`).addTo(routeLayer);
        drawnAirports.add(route.to.i);
      }
    });
    const plane = L.marker(routes[0].points[0], {
      icon: L.divIcon({ className: 'route-plane-marker', html: '<span class="route-plane" aria-hidden="true">✈</span>', iconSize: [34, 34], iconAnchor: [17, 17] }),
      interactive: false,
      keyboard: false,
      zIndexOffset: 1000
    }).addTo(routeLayer);
    const duration = 7000;
    const roundTrip = mode === 'round';
    const cycleDuration = duration * (roundTrip ? 2 : routes.length);
    let start;
    const animatePlane = time => {
      if (start === undefined) start = time;
      const elapsed = (time - start) % cycleDuration;
      const routeIndex = roundTrip ? 0 : Math.floor(elapsed / duration);
      const routeElapsed = elapsed % duration;
      const forward = routeElapsed / duration;
      const progress = roundTrip && elapsed >= duration ? 1 - forward : forward;
      const points = routes[routeIndex].points;
      const position = progress * (points.length - 1), index = Math.floor(position), fraction = position - index;
      const a = points[index], b = points[Math.min(index + 1, points.length - 1)];
      plane.setLatLng([a[0] + (b[0] - a[0]) * fraction, a[1] + (b[1] - a[1]) * fraction]);
      routeFrame = requestAnimationFrame(animatePlane);
    };
    routeFrame = requestAnimationFrame(animatePlane);
  };

  let airportSlot = 'to';
  const focusAp = a => {
    routeSelection[airportSlot] = a.i;
    if (airportSlot === 'from' || airportSlot === 'to') setSel(airportSlot, a.i);
    drawRoute();
    document.dispatchEvent(new CustomEvent('world-traveler:airport-selected', { detail: { airport: a, slot: airportSlot } }));
    panel.classList.add('hidden');
    const content = document.createElement('div');
    content.className = 'airport-detail-popup';
    const popup = L.popup({ maxWidth: 520, minWidth: 320, autoPanPadding: [20, 20], closeButton: false })
      .setLatLng([a.la, a.lo])
      .setContent(content);
    renderPanel(content, a);
    popup.openOn(map);
  };

  function countryPanel(cc, nm) {
    const list = cc ? byCountry(air, cc) : [];
    panel.classList.remove('hidden');
    panel.innerHTML = `<div class="card"><div class="panel-heading"><h2>${cc ? flag(cc) + ' ' + ccName(cc) : nm}</h2><button class="panel-close" type="button" aria-label="Tutup detail negara">&times;</button></div><span class="tag">${list.length} bandara</span>
      ${list.length ? `<ul class="ap">${list.map(a => `<li data-i="${a.i}">${a.i}: ${a.m}</li>`).join('')}</ul>` : '<p class="empty">Belum ada data bandara untuk negara ini. Tambahkan ke data/airports.json.</p>'}</div>`;
    panel.querySelector('.panel-close').onclick = closePanel;
    panel.querySelectorAll('li').forEach(li => li.onclick = () => focusAp(air.find(a => a.i === li.dataset.i)));
  }

  function closePanel() {
    if (sel) gj.resetStyle(sel);
    sel = null;
    cluster.clearLayers();
    map.closePopup();
    panel.classList.add('hidden');
  }

  function pick(l, cc, nm) {
    map.closePopup();
    if (sel) gj.resetStyle(sel);
    sel = null;
    if (!l) { const pts = byCountry(air, cc).map(a => [a.la, a.lo]); if (pts.length) map.flyToBounds(pts, { maxZoom: 6 }); }
    if (l) { sel = l; l.setStyle({ fillColor: themeColor('--accent') || '#117c86', fillOpacity: .74, weight: 2 }); l.bringToFront(); map.flyToBounds(l.getBounds(), { duration: 1, maxZoom: 6 }); }
    cluster.clearLayers();
    byCountry(air, cc).forEach(a => L.marker([a.la, a.lo], {
      cc: a.cc,
      city: a.m,
      icon: L.divIcon({ className: '', html: '<span class="airport-pin" aria-hidden="true">✈</span>', iconSize: [24, 24], iconAnchor: [12, 12] })
    })
      .bindTooltip(a.m, { direction: 'top', sticky: true })
      .on('click', () => focusAp(a)).addTo(cluster));
    countryPanel(cc, nm);
  }

  document.addEventListener('world-traveler:airport-slot', event => {
    if (event.detail === 'from' || event.detail === 'to' || /^to-\d+$/.test(event.detail)) {
      airportSlot = event.detail;
      if (!(airportSlot in routeSelection)) routeSelection[airportSlot] = null;
    }
  });
  document.addEventListener('world-traveler:airport-slot-cleared', event => {
    delete routeSelection[event.detail];
    drawRoute();
  });
  document.addEventListener('world-traveler:trip-mode', drawRoute);
  document.addEventListener('world-traveler:country-selected', event => {
    const cc = event.detail.cc;
    if (cc) pick(byCC[cc], cc, ccName(cc));
  });
  document.addEventListener('world-traveler:route-swapped', event => {
    routeSelection.from = event.detail.from;
    routeSelection.to = event.detail.to;
    drawRoute();
  });

  document.getElementById('reset').onclick = () => {
    closePanel();
    map.flyTo(...HOME);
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
