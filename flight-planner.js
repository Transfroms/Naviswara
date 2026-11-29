
// Great-circle (geodesik) dengan longitudo disambung agar tidak melompat di antimeridian.
function arc(a, b, n = 80) {
  const r = Math.PI / 180, v = p => [Math.cos(p.la * r) * Math.cos(p.lo * r), Math.cos(p.la * r) * Math.sin(p.lo * r), Math.sin(p.la * r)];
  const A = v(a), B = v(b), d = Math.acos(Math.max(-1, Math.min(1, A[0] * B[0] + A[1] * B[1] + A[2] * B[2])));
  if (d === 0) return [[a.la, a.lo], [b.la, b.lo]];
  const pts = [];
  for (let i = 0; i <= n; i++) {
    const f = i / n, s1 = Math.sin((1 - f) * d) / Math.sin(d), s2 = Math.sin(f * d) / Math.sin(d);
    const x = s1 * A[0] + s2 * B[0], y = s1 * A[1] + s2 * B[1], z = s1 * A[2] + s2 * B[2];
    pts.push([Math.atan2(z, Math.hypot(x, y)) / r, Math.atan2(y, x) / r]);
  }
  for (let i = 1; i < pts.length; i++) {
    while (pts[i][1] - pts[i - 1][1] > 180) pts[i][1] -= 360;
    while (pts[i][1] - pts[i - 1][1] < -180) pts[i][1] += 360;
  }
  return pts;
}

async function initPlanner() {
  const $ = id => document.getElementById(id), air = await loadAirports(), map = makeMap('rmap'), layer = L.layerGroup().addTo(map);
  const ccs = [...new Set(air.map(a => a.cc))].sort((x, y) => ccName(x).localeCompare(ccName(y)));
  const popAir = (cid, aid) => $(aid).innerHTML = air.filter(a => a.cc === $(cid).value).sort((x, y) => x.m.localeCompare(y.m)).map(a => `<option value="${a.i}">${a.i}: ${a.m}, ${a.n}</option>`).join('');
  const put = (cid, aid, iata) => { const a = air.find(x => x.i === iata); if (a) $(cid).value = a.cc; popAir(cid, aid); if (a) $(aid).value = iata; };

  ['fc', 'tc'].forEach(id => $(id).innerHTML = ccs.map(c => `<option value="${c}">${flag(c)} ${ccName(c)}</option>`).join(''));
  const s = getSel(); put('fc', 'fa', s.from || 'CGK'); put('tc', 'ta', s.to || 'NRT');
  $('fc').onchange = () => popAir('fc', 'fa'); $('tc').onchange = () => popAir('tc', 'ta');
  $('swap').onclick = () => { const f = $('fa').value, t = $('ta').value; put('fc', 'fa', t); put('tc', 'ta', f); };
  $('trip').onchange = () => {
    const round = $('trip').value === 'round';
    $('retwrap').classList.toggle('hidden', !round);
    $('ret').classList.toggle('hidden', !round);
    $('ret').required = round;
  };
  $('date').min = $('ret').min = new Date().toISOString().slice(0, 10);
  $('date').value = $('date').min;

  $('plan').onsubmit = e => {
    e.preventDefault();
    const A = air.find(x => x.i === $('fa').value), B = air.find(x => x.i === $('ta').value), round = $('trip').value === 'round';
    if (!A || !B || A === B) return $('out').innerHTML = '<p class="empty">Pilih dua bandara yang berbeda.</p>';
    if (round && (!$('ret').value || $('ret').value < $('date').value)) return $('out').innerHTML = '<p class="empty">Tanggal pulang harus sama dengan atau setelah tanggal berangkat.</p>';
    setSel('from', A.i); setSel('to', B.i);
    const km = distanceKm(A, B), [d1, d2] = estimateDuration(km);
    const pax = Math.max(1, Math.min(9, Number($('pax').value) || 1)), cur = $('cur').value;
    const p = estimatePrice({ km, cls: $('cls').value, pax, round, intl: A.cc !== B.cc });
    const hm = h => { const m = Math.round(h * 60); return `${Math.floor(m / 60)}j ${m % 60}m`; };
    $('out').innerHTML = `<div class="card"><h3>${A.m} (${A.i}) ke ${B.m} (${B.i})</h3><span class="tag">Perkiraan Harga Simulasi</span>
      <p class="big">${fmt(p.min, cur)} – ${fmt(p.max, cur)}</p><small>per penumpang, ${round ? 'Round Trip' : 'One Way'}</small>
      <p>Total ${pax} penumpang: <b>${fmt(p.totMin, cur)} – ${fmt(p.totMax, cur)}</b></p>
      <p>Jarak ${Math.round(km).toLocaleString('id-ID')} km. Durasi langsung ${hm(d1)} – ${hm(d2)}.</p>
      <small>Harga adalah simulasi berdasarkan jarak, kelas, dan rute, bukan harga tiket real-time. Durasi adalah estimasi, bukan jadwal resmi maskapai.</small></div>`;
    layer.clearLayers();
    const pts = arc(A, B), mk = (x, color) => L.circleMarker([x.la, x.lo], { radius: 9, color: '#fff', weight: 3, fillColor: color, fillOpacity: 1 }).bindTooltip(`${x.i}: ${x.m}`, { permanent: true }).addTo(layer);
    L.polyline(pts, { color: '#1677FF', weight: 4, dashArray: '10 10', className: 'route' }).addTo(layer);
    mk(A, '#63C7A5'); mk(B, '#FFAD5C');
    map.fitBounds(L.latLngBounds(pts), { padding: [50, 50] });
  };
}
