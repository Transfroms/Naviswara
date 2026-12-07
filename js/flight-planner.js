/* Halaman Plan Trip: pilih rute, data penumpang, pembayaran (SIMULASI), e-ticket. Dipanggil oleh main.js. */
async function initPlanner() {
  const $ = id => document.getElementById(id), $$ = s => [...document.querySelectorAll(s)];
  const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt() + ';');
  const CLS = { economy: 'Economy', premium: 'Premium Economy', business: 'Business', first: 'First Class' };
  const themeColor = name => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  const METHODS = [['va', 'Virtual Account', 'Transfer lewat ATM atau mobile banking'], ['qris', 'QRIS', 'Scan dari e-wallet atau mobile banking'], ['card', 'Kartu kredit/debit', 'Simulasi, tanpa nomor kartu']];
  const air = await loadAirports(), map = makeMap('rmap'), layer = L.layerGroup().addTo(map);
  const ccs = [...new Set(air.map(a => a.cc))].sort((x, y) => ccName(x).localeCompare(ccName(y)));
  const S = { step: 1, trip: 'one', names: [], method: '' };
  const stopList = $('multi-city-stops'), multiWrap = $('multi-city-wrap');
  let nextStopId = 0;

  const popAir = (c, a) => $(a).innerHTML = air.filter(x => x.cc === $(c).value).sort((x, y) => x.m.localeCompare(y.m)).map(x => `<option value="${x.i}">${x.i}: ${x.m}, ${x.n}</option>`).join('');
  const put = (c, a, i) => { const x = air.find(y => y.i === i); if (x) $(c).value = x.cc; popAir(c, a); if (x) $(a).value = i; };
  const dTxt = v => v ? new Date(v + 'T00:00').toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) : '';
  const hm = h => { const m = Math.round(h * 60); return `${Math.floor(m / 60)}j ${m % 60}m`; };
  const clock = (dep, h) => { const [a, b] = dep.split(':').map(Number), t = a * 60 + b + Math.round(h * 60); return String(Math.floor(t / 60) % 24).padStart(2, '0') + ':' + String(t % 60).padStart(2, '0') + (t >= 1440 ? ' (+1)' : ''); };
  const updateStopControls = () => {
    const rows = [...stopList.children];
    rows.forEach((row, i) => {
      row.querySelector('strong').textContent = `Tujuan lanjutan ${i + 1}`;
      row.querySelector('.remove-multi-stop').classList.toggle('hidden', rows.length === 1);
      row.querySelectorAll('select, input').forEach(input => { input.required = S.trip === 'multi'; });
    });
    $('add-multi-city').classList.toggle('hidden', rows.length >= 4);
  };
  const nextDate = value => {
    const date = new Date(value + 'T00:00:00');
    date.setDate(date.getDate() + 1);
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
  };
  const syncStopDates = () => {
    let min = nextDate($('date').value || $('date').min);
    stopList.querySelectorAll('input[type="date"]').forEach(input => {
      input.min = min;
      if (input.value && input.value < min) input.value = min;
      if (!input.value) input.value = min;
      min = nextDate(input.value);
    });
  };
  const addStop = () => {
    if (stopList.children.length >= 4) return;
    const id = ++nextStopId, row = document.createElement('div');
    row.className = 'multi-city-stop';
    row.innerHTML = `<div class="multi-city-stop-head"><strong>Tujuan lanjutan</strong><button class="remove-multi-stop" type="button" aria-label="Hapus tujuan lanjutan">Hapus</button></div>
      <div class="multi-city-stop-fields">
        <label>Negara tujuan<select id="mc-country-${id}" class="field"><option value="">Pilih negara</option>${ccs.map(c => `<option value="${c}">${flag(c)} ${esc(ccName(c))}</option>`).join('')}</select></label>
        <label>Bandara tujuan<select id="mc-airport-${id}" class="field"><option value="">Pilih bandara</option></select></label>
        <label>Tanggal berangkat<input id="mc-date-${id}" class="field" type="date"></label>
      </div>`;
    const country = row.querySelector(`#mc-country-${id}`), airport = row.querySelector(`#mc-airport-${id}`), date = row.querySelector(`#mc-date-${id}`);
    date.value = $('date').value || $('date').min;
    country.onchange = () => {
      airport.innerHTML = '<option value="">Pilih bandara</option>' + air.filter(a => a.cc === country.value).sort((a, b) => a.m.localeCompare(b.m)).map(a => `<option value="${a.i}">${a.i}: ${esc(a.m)}, ${esc(a.n)}</option>`).join('');
    };
    date.onchange = syncStopDates;
    row.querySelector('.remove-multi-stop').onclick = () => {
      if (stopList.children.length <= 1) return;
      row.remove(); updateStopControls(); syncStopDates();
    };
    stopList.append(row); updateStopControls(); syncStopDates();
  };
  let tt; const say = m => { const t = $('toast'); t.textContent = m; t.classList.add('show'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('show'), 3000); };

  ['fc', 'tc'].forEach(id => $(id).innerHTML = ccs.map(c => `<option value="${c}">${flag(c)} ${ccName(c)}</option>`).join(''));
  const s = getSel(); put('fc', 'fa', s.from || 'CGK'); put('tc', 'ta', s.to || 'NRT');
  $('fc').onchange = () => popAir('fc', 'fa');
  $('tc').onchange = () => { popAir('tc', 'ta'); if ($('ta').value) setSel('to', $('ta').value); };
  $('ta').onchange = () => { if ($('ta').value) setSel('to', $('ta').value); };
  $('swap').onclick = () => { const f = $('fa').value, t = $('ta').value; put('fc', 'fa', t); put('tc', 'ta', f); $('swap').classList.toggle('flip'); };
  $('date').min = $('ret').min = new Date(Date.now() - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
  $('date').value = $('date').min;
  $('date').onchange = syncStopDates;
  $('add-multi-city').onclick = addStop;
  try { // preferensi akun (Supabase) dari halaman Setting
    const key = Object.keys(localStorage).find(k => /^sb-.+-auth-token$/.test(k)), u = key && (JSON.parse(localStorage.getItem(key)) || {}).user, pr = u && u.user_metadata && u.user_metadata.prefs;
    if (pr) { if (pr.cls) $('cls').value = pr.cls; if (pr.cur) $('cur').value = pr.cur; if (pr.pax) $('pax').value = pr.pax; }
  } catch (e) { /* abaikan */ }
  $$('#trip-seg button').forEach(b => b.onclick = () => {
    S.trip = b.dataset.trip; $$('#trip-seg button').forEach(x => x.classList.toggle('sel', x === b));
    $('retwrap').classList.toggle('hidden', S.trip !== 'round'); $('ret').required = S.trip === 'round';
    multiWrap.classList.toggle('hidden', S.trip !== 'multi');
    if (S.trip === 'multi' && !stopList.children.length) addStop();
    updateStopControls(); syncStopDates();
    S.legs = []; S.opt = null; $('out').innerHTML = ''; $('to2').disabled = true; sum();
  });
  $$('.qty button').forEach(b => b.onclick = () => { $('pax').value = Math.max(1, Math.min(9, (+$('pax').value || 1) + +b.dataset.d)); });

  /* Peta ringkasan: rute putus-putus dan pesawat bergerak */
  let raf;
  const drawRoute = (legs, roundTrip = false) => {
    cancelAnimationFrame(raf); layer.clearLayers();
    if (!legs.length) return;
    const routes = legs.map(leg => ({ ...leg, points: straightRoute(leg.from, leg.to) }));
    const dot = (airport, color) => L.circleMarker([airport.la, airport.lo], { radius: 8, color: '#fff', weight: 3, fillColor: color, fillOpacity: 1 }).bindTooltip(`${airport.i}: ${airport.m}`).addTo(layer);
    const seen = new Set();
    routes.forEach((route, i) => {
      L.polyline(route.points, { color: themeColor('--accent') || '#117c86', weight: 4, dashArray: '10 10', className: 'route' }).addTo(layer);
      if (!seen.has(route.from.i)) { dot(route.from, i ? (themeColor('--sky') || '#a5d8d8') : (themeColor('--green') || '#3c9b7d')); seen.add(route.from.i); }
      if (!seen.has(route.to.i)) { dot(route.to, i === routes.length - 1 ? (themeColor('--orange') || '#e99a6b') : (themeColor('--sky') || '#a5d8d8')); seen.add(route.to.i); }
    });
    const routePoints = routes.map(route => route.points).flat();
    const plane = L.marker(routePoints[0], { icon: L.divIcon({ className: 'route-plane-marker', html: '<span class="route-plane">✈</span>', iconSize: [34, 34], iconAnchor: [17, 17] }), interactive: false }).addTo(layer);
    map.fitBounds(L.latLngBounds(routePoints), { padding: [40, 40] });
    const legDuration = 7000, cycleDuration = legDuration * (roundTrip ? 2 : routes.length);
    let t0;
    const f = t => {
      t0 ??= t;
      const elapsed = (t - t0) % cycleDuration, index = roundTrip ? 0 : Math.floor(elapsed / legDuration);
      const progress = roundTrip && elapsed >= legDuration ? 1 - (elapsed % legDuration) / legDuration : (elapsed % legDuration) / legDuration;
      const points = routes[index].points, position = progress * (points.length - 1), pointIndex = Math.floor(position), fraction = position - pointIndex;
      const a = points[pointIndex], b = points[Math.min(pointIndex + 1, points.length - 1)];
      plane.setLatLng([a[0] + (b[0] - a[0]) * fraction, a[1] + (b[1] - a[1]) * fraction]);
      raf = requestAnimationFrame(f);
    };
    raf = requestAnimationFrame(f);
  };

  /* Rincian biaya (dalam IDR, ditampilkan dalam mata uang pilihan) */
  const bill = () => { const base = S.opt.price * S.pax, tax = Math.round(base * 0.11 / 1000) * 1000, fee = 15000 * S.pax; return { base, tax, fee, total: base + tax + fee }; };
  const countTo = (el, idr) => { let t0; const f = t => { t0 ??= t; const k = Math.min(1, (t - t0) / 600); el.textContent = fmt(idr * (1 - (1 - k) ** 3), S.cur); if (k < 1) requestAnimationFrame(f); }; requestAnimationFrame(f); };
  const sum = () => {
    const el = $('sum'); if (!S.legs || !S.legs.length) { el.innerHTML = '<p class="empty">Pilih rute untuk melihat ringkasan pesanan.</p>'; return; }
    const b = S.opt && bill();
    const route = [S.legs[0].from, ...S.legs.map(leg => leg.to)];
    const itinerary = S.trip === 'multi' ? S.legs.map((leg, i) => `<dt>Segmen ${i + 1}</dt><dd>${leg.from.i} → ${leg.to.i} · ${dTxt(leg.date)}</dd>`).join('') : '';
    el.innerHTML = `<h3>${route.map(airport => airport.i).join(' → ')}</h3><p class="muted">${route.map(airport => esc(airport.m)).join(' → ')}</p>
      <dl>${S.trip === 'multi' ? itinerary : `<dt>Berangkat</dt><dd>${dTxt(S.date)}</dd>${S.round ? `<dt>Pulang</dt><dd>${dTxt(S.ret)}</dd>` : ''}`}<dt>Penumpang</dt><dd>${S.pax} · ${CLS[S.cls]}</dd><dt>Jarak</dt><dd>${Math.round(S.km).toLocaleString('id-ID')} km</dd>${S.opt ? `<dt>Paket</dt><dd>${S.opt.name}, ${S.opt.legs.map(leg => leg.dep).join(' / ')}</dd>` : ''}</dl>
      ${b ? `<div class="bill"><div><span>Tiket × ${S.pax}</span><span>${fmt(b.base, S.cur)}</span></div><div><span>Pajak 11%</span><span>${fmt(b.tax, S.cur)}</span></div><div><span>Biaya layanan</span><span>${fmt(b.fee, S.cur)}</span></div><div class="tot"><span>Total</span><b id="tot"></b></div></div>` : '<p class="empty">Pilih paket penerbangan untuk melihat total.</p>'}`;
    if (b) countTo($('tot'), b.total);
  };

  /* Langkah */
  const go = n => {
    S.step = n;
    $$('.step').forEach(x => x.classList.toggle('active', +x.dataset.step === n));
    $$('#stepper li').forEach((li, i) => { li.classList.toggle('on', i + 1 === n); li.classList.toggle('done', i + 1 < n); });
    $('stepper').style.setProperty('--p', (n - 1) / 3);
    if (n === 2) $('pax-list').innerHTML = Array.from({ length: S.pax }, (_, i) => `<label>Penumpang ${i + 1}<input class="field" required minlength="2" autocomplete="name" placeholder="Nama sesuai kartu identitas" value="${esc(S.names[i] || '')}"></label>`).join('');
    if (n === 3) buildPay();
    if (n === 4) buildTicket();
    sum(); $('trip-top').scrollIntoView({ behavior: 'smooth', block: 'start' });
  };
  $$('#stepper li').forEach((li, i) => li.onclick = () => { if (i + 1 < S.step && S.step < 4) go(i + 1); });
  $$('[data-back]').forEach(b => b.onclick = () => go(S.step - 1));
  $('to2').onclick = () => go(2);

  /* Langkah 1: cari penerbangan */
  $('plan').onsubmit = e => {
    e.preventDefault();
    const A = air.find(x => x.i === $('fa').value), firstTo = air.find(x => x.i === $('ta').value), round = S.trip === 'round', multi = S.trip === 'multi';
    if (!A || !firstTo || A === firstTo) return say('Pilih dua bandara yang berbeda.');
    if (round && (!$('ret').value || $('ret').value < $('date').value)) return say('Tanggal pulang harus sama dengan atau setelah tanggal berangkat.');
    const legs = [{ from: A, to: firstTo, date: $('date').value }];
    if (multi) {
      if (!stopList.children.length) return say('Tambahkan setidaknya satu kota lanjutan.');
      let from = firstTo, previousDate = $('date').value;
      for (const row of stopList.children) {
        const country = row.querySelector('select[id^="mc-country-"]'), airportField = row.querySelector('select[id^="mc-airport-"]'), dateField = row.querySelector('input[type="date"]');
        const to = air.find(x => x.i === airportField.value);
        if (!country.value || !to || !dateField.value) return say('Lengkapi negara, bandara, dan tanggal untuk setiap kota lanjutan.');
        if (to === from) return say('Bandara tujuan harus berbeda dari bandara sebelumnya.');
        if (dateField.value <= previousDate) return say('Tanggal segmen lanjutan harus setelah segmen sebelumnya.');
        legs.push({ from, to, date: dateField.value }); from = to; previousDate = dateField.value;
      }
    }
    const B = legs[legs.length - 1].to;
    Object.assign(S, { A, B, legs, round, date: $('date').value, ret: $('ret').value, pax: Math.max(1, Math.min(9, +$('pax').value || 1)), cls: $('cls').value, cur: $('cur').value, opt: null });
    setSel('from', A.i); setSel('to', firstTo.i);
    S.km = legs.reduce((total, leg) => total + distanceKm(leg.from, leg.to), 0);
    const packages = [
      { name: 'Hemat', dep: '06:30', duration: 'long', band: 'min', perks: ['Bagasi kabin 7 kg', 'Tidak bisa refund'] },
      { name: 'Reguler', dep: '12:15', duration: 'average', band: 'mid', perks: ['Bagasi 20 kg', 'Reschedule berbayar'] },
      { name: 'Fleksibel', dep: '19:40', duration: 'short', band: 'max', perks: ['Bagasi 30 kg', 'Refund dan reschedule gratis'] }
    ];
    S.opts = packages.map(pkg => {
      const optionLegs = legs.map((leg, index) => {
        const km = distanceKm(leg.from, leg.to), [d1, d2] = estimateDuration(km);
        const duration = pkg.duration === 'long' ? d2 : pkg.duration === 'short' ? d1 : (d1 + d2) / 2;
        const price = estimatePrice({ km, cls: S.cls, pax: 1, round: round && index === 0, intl: leg.from.cc !== leg.to.cc });
        const fare = pkg.band === 'min' ? price.min : pkg.band === 'max' ? price.max : Math.round((price.min + price.max) / 100000) * 50000;
        return { ...leg, dep: pkg.dep, arr: clock(pkg.dep, duration), dur: duration, price: fare };
      });
      return { ...pkg, legs: optionLegs, dur: optionLegs.reduce((total, leg) => total + leg.dur, 0), price: optionLegs.reduce((total, leg) => total + leg.price, 0) };
    });
    const tripLabel = round ? 'pulang pergi' : multi ? `${legs.length} segmen multi-kota` : 'langsung';
    $('out').innerHTML = S.opts.map((o, i) => `<button type="button" class="opt" style="--i:${i}" data-i="${i}"><span class="t">${o.name} · ${o.legs.map(leg => `${leg.dep} → ${leg.arr}`).join(' / ')}</span><span class="p">${fmt(o.price, S.cur)}</span><small>${hm(o.dur)} total · ${tripLabel} · per penumpang</small><span class="perks">${o.perks.map(x => `<span>${x}</span>`).join('')}</span></button>`).join('') + '<small class="muted">Harga dan jam adalah simulasi, bukan jadwal maskapai.</small>';
    $('to2').disabled = true; drawRoute(legs, round); sum();
    $('out').scrollIntoView({ behavior: 'smooth', block: 'center' });
  };
  $('out').onclick = e => {
    const b = e.target.closest('.opt'); if (!b) return;
    S.opt = S.opts[+b.dataset.i]; $$('.opt').forEach(x => x.classList.toggle('sel', x === b)); $('to2').disabled = false; sum();
  };

  /* Langkah 2: penumpang */
  $('pax-form').onsubmit = e => {
    e.preventDefault();
    S.names = $$('#pax-list input').map(i => i.value.trim()); go(3);
  };

  /* Langkah 3: pembayaran (demo) */
  const digits = n => Array.from({ length: n }, () => Math.random() * 10 | 0).join('');
  const qr = () => {
    let k = 7, d = ''; const r = () => (k = k * 16807 % 2147483647) / 2147483647;
    for (let y = 0; y < 21; y++) for (let x = 0; x < 21; x++) {
      const fx = x < 7 ? x : x > 13 ? x - 14 : -1, fy = y < 7 ? y : y > 13 ? y - 14 : -1;
      const fin = fx >= 0 && fy >= 0 && !(x > 13 && y > 13), quiet = (x < 8 && y < 8) || (x > 12 && y < 8) || (x < 8 && y > 12);
      const on = fin ? fx % 6 === 0 || fy % 6 === 0 || (fx >= 2 && fx <= 4 && fy >= 2 && fy <= 4) : !quiet && r() > .5;
      if (on) d += `<rect x="${x}" y="${y}" width="1" height="1"/>`;
    }
    return `<svg viewBox="0 0 21 21" aria-label="Kode QR contoh" fill="#152D4A">${d}</svg>`;
  };
  const showPay = () => {
    const m = S.method, el = $('pd'); if (!m) { el.innerHTML = ''; return; }
    el.innerHTML = '<div class="pay-box">' + (m === 'va'
      ? '<label for="bank" style="margin-top:0">Pilih bank</label><select id="bank" class="field"><option value="8277">BCA</option><option value="8870">Mandiri</option><option value="8808">BNI</option><option value="2626">BRI</option></select><div class="va"><div><small>Nomor Virtual Account (demo)</small><br><b id="vano"></b></div><button class="btn ghost" type="button" id="cp">Salin</button></div>'
      : m === 'qris' ? `<div class="qr">${qr()}</div><p class="note">Kode QR contoh untuk demo, tidak bisa dipindai.</p>`
      : '<p class="note">Mode demo: tidak ada pembayaran kartu sungguhan, jadi nomor kartu tidak diminta.</p>') + '</div>';
    if (m === 'va') {
      const set = () => $('vano').textContent = ($('bank').value + digits(12)).replace(/(.{4})/g, '$1 ').trim();
      set(); $('bank').onchange = set;
      $('cp').onclick = () => { if (navigator.clipboard) navigator.clipboard.writeText($('vano').textContent.replace(/\s/g, '')); say('Nomor VA disalin.'); };
    }
  };
  const buildPay = () => {
    $('methods').innerHTML = METHODS.map(([id, t, d]) => `<button type="button" class="method${S.method === id ? ' sel' : ''}" data-m="${id}"><b>${t}</b><span>${d}</span></button>`).join('');
    $('pay').textContent = 'Bayar (simulasi) ' + fmt(bill().total, S.cur); showPay();
  };
  $('methods').onclick = e => {
    const b = e.target.closest('.method'); if (!b || S.method === b.dataset.m) return;
    S.method = b.dataset.m; $$('.method').forEach(x => x.classList.toggle('sel', x === b)); showPay();
  };
  const confetti = () => {
    const box = $('confetti'), col = ['--accent', '--sky', '--green', '--orange', '--yellow'].map(themeColor);
    box.innerHTML = Array.from({ length: 36 }, () => `<i style="left:${Math.random() * 100}%;background:${col[Math.random() * 5 | 0]};--d:${2 + Math.random() * 1.8}s;--w:${Math.random() * .5}s"></i>`).join('');
    setTimeout(() => box.innerHTML = '', 4500);
  };
  $('pay').onclick = () => {
    if (!S.method) return say('Pilih metode pembayaran dulu.');
    S.code = 'NVS-' + Array.from({ length: 6 }, () => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[Math.random() * 32 | 0]).join('');
    $('proc').classList.remove('hidden');
    setTimeout(() => { $('proc').classList.add('hidden'); go(4); confetti(); }, 2400);
  };

  /* Langkah 4: e-ticket */
  const buildTicket = () => {
    const o = S.opt, b = bill(), m = METHODS.find(x => x[0] === S.method)[1];
    const ticketRoute = S.trip === 'multi'
      ? `<div class="tk-legs">${o.legs.map((leg, i) => `<div class="tk-leg"><div><b>${leg.from.i} → ${leg.to.i}</b><small>${esc(leg.from.m)} ke ${esc(leg.to.m)}</small></div><div><em>${leg.dep} → ${leg.arr}</em><small>Segmen ${i + 1} · ${dTxt(leg.date)}</small></div></div>`).join('')}</div>`
      : `<div class="tk-route"><div><b>${S.A.i}</b><small>${esc(S.A.m)}</small><em>${o.legs[0].dep}</em></div><div class="tk-line"><i>✈</i></div><div><b>${S.B.i}</b><small>${esc(S.B.m)}</small><em>${o.legs[0].arr}</em></div></div>`;
    const itinerary = S.trip === 'multi'
      ? o.legs.map((leg, i) => `<dt>Segmen ${i + 1}</dt><dd>${leg.from.i} → ${leg.to.i} · ${dTxt(leg.date)}</dd>`).join('')
      : `<dt>Berangkat</dt><dd>${dTxt(S.date)}</dd>${S.round ? `<dt>Pulang</dt><dd>${dTxt(S.ret)}</dd>` : ''}`;
    $('ticket').innerHTML = `<div class="ok"><svg viewBox="0 0 56 56" aria-hidden="true"><circle cx="28" cy="28" r="26"/><path d="M16 29l8 8 16-17"/></svg><h2>Pembayaran berhasil</h2><p class="sub">Kode booking <b>${S.code}</b>. Ini simulasi, bukan tiket asli.</p></div>
      <article class="ticket"><header><span>Naviswara · E-ticket</span><b>${S.code}</b></header>
        ${ticketRoute}
        <dl>${itinerary}<dt>Paket</dt><dd>${o.name}, ${hm(o.dur)}</dd><dt>Kelas</dt><dd>${CLS[S.cls]}</dd><dt>Penumpang</dt><dd>${S.names.map(n => esc(n)).join('<br>')}</dd><dt>Pembayaran</dt><dd>${m}</dd><dt>Total</dt><dd><b>${fmt(b.total, S.cur)}</b></dd></dl></article>
      <div class="nav-row"><button class="btn ghost" type="button" onclick="window.print()">Cetak tiket</button><a class="btn" href="plan-trip.html">Rencanakan lagi</a></div>`;
  };
  sum();
}
