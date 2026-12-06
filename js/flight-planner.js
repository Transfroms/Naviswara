/* Halaman Plan Trip: pilih rute, data penumpang, pembayaran (SIMULASI), e-ticket. Dipanggil oleh main.js. */
async function initPlanner() {
  const $ = id => document.getElementById(id), $$ = s => [...document.querySelectorAll(s)];
  const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt() + ';');
  const CLS = { economy: 'Economy', premium: 'Premium Economy', business: 'Business', first: 'First Class' };
  const METHODS = [['va', 'Virtual Account', 'Transfer lewat ATM atau mobile banking'], ['qris', 'QRIS', 'Scan dari e-wallet atau mobile banking'], ['card', 'Kartu kredit/debit', 'Simulasi, tanpa nomor kartu']];
  const air = await loadAirports(), map = makeMap('rmap'), layer = L.layerGroup().addTo(map);
  const ccs = [...new Set(air.map(a => a.cc))].sort((x, y) => ccName(x).localeCompare(ccName(y)));
  const S = { step: 1, trip: 'one', legs: [], names: [], method: '' };
  let multiConfigured = false;

  const popAir = (c, a) => $(a).innerHTML = air.filter(x => x.cc === $(c).value).sort((x, y) => x.m.localeCompare(y.m)).map(x => `<option value="${x.i}">${x.i}: ${x.m}, ${x.n}</option>`).join('');
  const put = (c, a, i) => { const x = air.find(y => y.i === i); if (x) $(c).value = x.cc; popAir(c, a); if (x) $(a).value = i; };
  const airportOptions = (cc, selected) => air.filter(a => a.cc === cc).sort((a, b) => a.m.localeCompare(b.m)).map(a => `<option value="${a.i}"${a.i === selected ? ' selected' : ''}>${a.i}: ${esc(a.m)}, ${esc(a.n)}</option>`).join('');
  const countryOptions = selected => ccs.map(cc => `<option value="${cc}"${cc === selected ? ' selected' : ''}>${flag(cc)} ${esc(ccName(cc))}</option>`).join('');
  const dTxt = v => v ? new Date(v + 'T00:00').toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) : '';
  const dateISO = date => new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  const addDays = (value, days) => { const date = new Date(value + 'T00:00'); date.setDate(date.getDate() + days); return dateISO(date); };
  const hm = h => { const m = Math.round(h * 60); return `${Math.floor(m / 60)}j ${m % 60}m`; };
  const clock = (dep, h) => { const [a, b] = dep.split(':').map(Number), t = a * 60 + b + Math.round(h * 60); return String(Math.floor(t / 60) % 24).padStart(2, '0') + ':' + String(t % 60).padStart(2, '0') + (t >= 1440 ? ' (+1)' : ''); };
  let tt; const say = m => { const t = $('toast'); t.textContent = m; t.classList.add('show'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('show'), 3000); };

  ['fc', 'tc'].forEach(id => $(id).innerHTML = ccs.map(c => `<option value="${c}">${flag(c)} ${ccName(c)}</option>`).join(''));
  const s = getSel(); put('fc', 'fa', s.from || 'CGK'); put('tc', 'ta', s.to || 'NRT');
  const today = dateISO(new Date());
  $('date').min = $('ret').min = today;
  $('date').value = today;
  const nextDestination = air.find(a => a.i === 'SIN' && a.i !== $('ta').value) || air.find(a => a.i !== $('ta').value) || air[0];
  S.legs = [
    { from: $('fa').value, to: $('ta').value, date: today },
    { from: $('ta').value, to: nextDestination.i, date: addDays(today, 1) }
  ];
  const renderMultiLegs = () => {
    $('multi-legs').innerHTML = S.legs.map((leg, index) => {
      const from = air.find(a => a.i === leg.from) || air[0], to = air.find(a => a.i === leg.to) || air[0];
      return `<article class="multi-leg">
        <div class="multi-leg-head"><b>Penerbangan ${index + 1}</b>${index === S.legs.length - 1 && index > 1 ? '<button class="remove-leg" type="button" aria-label="Hapus penerbangan terakhir">Hapus</button>' : ''}</div>
        <div class="multi-route-grid">
          <div class="multi-side"><label for="mc-from-country-${index}">Negara keberangkatan</label><select id="mc-from-country-${index}" class="field" data-leg-country="${index}:from">${countryOptions(from.cc)}</select><label for="mc-from-airport-${index}">Bandara keberangkatan</label><select id="mc-from-airport-${index}" class="field" data-leg-airport="${index}:from">${airportOptions(from.cc, from.i)}</select></div>
          <span class="multi-arrow" aria-hidden="true">→</span>
          <div class="multi-side"><label for="mc-to-country-${index}">Negara tujuan</label><select id="mc-to-country-${index}" class="field" data-leg-country="${index}:to">${countryOptions(to.cc)}</select><label for="mc-to-airport-${index}">Bandara tujuan</label><select id="mc-to-airport-${index}" class="field" data-leg-airport="${index}:to">${airportOptions(to.cc, to.i)}</select></div>
        </div>
        <label for="mc-date-${index}">Tanggal berangkat</label><input id="mc-date-${index}" class="field" type="date" min="${index ? S.legs[index - 1].date : today}" value="${leg.date}" data-leg-date="${index}" required>
      </article>`;
    }).join('');
    $('add-leg').disabled = S.legs.length >= 5;
  };
  renderMultiLegs();
  $('fc').onchange = () => popAir('fc', 'fa');
  $('tc').onchange = () => { popAir('tc', 'ta'); if ($('ta').value) setSel('to', $('ta').value); };
  $('ta').onchange = () => { if ($('ta').value) setSel('to', $('ta').value); };
  $('swap').onclick = () => { const f = $('fa').value, t = $('ta').value; put('fc', 'fa', t); put('tc', 'ta', f); $('swap').classList.toggle('flip'); };
  $('multi-legs').onchange = event => {
    const country = event.target.closest('[data-leg-country]');
    const airport = event.target.closest('[data-leg-airport]');
    const date = event.target.closest('[data-leg-date]');
    if (country) {
      const [index, side] = country.dataset.legCountry.split(':');
      const leg = S.legs[+index], current = air.find(a => a.i === leg[side]);
      const next = current && current.cc === country.value ? current : air.find(a => a.cc === country.value);
      if (next) {
        leg[side] = next.i;
        $(`mc-${side}-airport-${index}`).innerHTML = airportOptions(country.value, next.i);
      }
    } else if (airport) {
      const [index, side] = airport.dataset.legAirport.split(':');
      S.legs[+index][side] = airport.value;
    } else if (date) {
      const index = +date.dataset.legDate;
      S.legs[index].date = date.value;
      for (let i = index + 1; i < S.legs.length; i++) {
        const input = $(`mc-date-${i}`);
        input.min = S.legs[i - 1].date || today;
      }
    }
  };
  $('multi-legs').onclick = event => {
    if (!event.target.closest('.remove-leg')) return;
    S.legs.pop();
    renderMultiLegs();
  };
  $('add-leg').onclick = () => {
    if (S.legs.length >= 5) return;
    const previous = S.legs[S.legs.length - 1], from = previous.to;
    const to = air.find(a => a.i === 'SIN' && a.i !== from) || air.find(a => a.i !== from) || air[0];
    S.legs.push({ from, to: to.i, date: addDays(previous.date || today, 1) });
    renderMultiLegs();
  };
  $$('#trip-seg button').forEach(b => b.onclick = () => {
    S.trip = b.dataset.trip; $$('#trip-seg button').forEach(x => x.classList.toggle('sel', x === b));
    const multi = S.trip === 'multi';
    if (multi && !multiConfigured) {
      const from = $('fa').value, to = $('ta').value;
      const next = air.find(a => a.i === 'SIN' && a.i !== to) || air.find(a => a.i !== to) || air[0];
      S.legs = [{ from, to, date: $('date').value || today }, { from: to, to: next.i, date: addDays($('date').value || today, 1) }];
      multiConfigured = true;
      renderMultiLegs();
    }
    $('single-route').classList.toggle('hidden', multi);
    $('multi-wrap').classList.toggle('hidden', !multi);
    $('single-datewrap').classList.toggle('hidden', multi);
    $('retwrap').classList.toggle('hidden', S.trip !== 'round');
    $('date').required = !multi;
    $('ret').required = S.trip === 'round';
    $('multi-legs').querySelectorAll('[data-leg-date]').forEach(input => { input.required = multi; });
  });
  $$('.qty button').forEach(b => b.onclick = () => { $('pax').value = Math.max(1, Math.min(9, (+$('pax').value || 1) + +b.dataset.d)); });

  /* Peta ringkasan: rute putus-putus dan pesawat bergerak */
  let raf;
  const drawRoute = routes => {
    cancelAnimationFrame(raf); layer.clearLayers();
    const paths = routes.map(({ A, B }) => straightRoute(A, B));
    const dot = (airport, color) => L.circleMarker([airport.la, airport.lo], { radius: 8, color: '#fff', weight: 3, fillColor: color, fillOpacity: 1 }).bindTooltip(`${airport.i}: ${airport.m}`).addTo(layer);
    const planes = routes.map(({ A, B }, index) => {
      const path = paths[index];
      L.polyline(path, { color: '#1677FF', weight: 4, dashArray: '10 10', className: 'route' }).addTo(layer);
      dot(A, index ? '#58C8F5' : '#63C7A5');
      dot(B, '#FFAD5C');
      return L.marker(path[0], { icon: L.divIcon({ className: 'route-plane-marker', html: '<span class="route-plane">✈</span>', iconSize: [34, 34], iconAnchor: [17, 17] }), interactive: false }).addTo(layer);
    });
    map.fitBounds(L.latLngBounds(paths.flat()), { padding: [40, 40] });
    let t0; const f = t => {
      t0 ??= t;
      const k = ((t - t0) % 7000) / 7000;
      planes.forEach((plane, index) => {
        const path = paths[index];
        plane.setLatLng([path[0][0] + (path[1][0] - path[0][0]) * k, path[0][1] + (path[1][1] - path[0][1]) * k]);
      });
      raf = requestAnimationFrame(f);
    };
    raf = requestAnimationFrame(f);
  };

  /* Rincian biaya (dalam IDR, ditampilkan dalam mata uang pilihan) */
  const bill = () => { const base = S.opt.price * S.pax, tax = Math.round(base * 0.11 / 1000) * 1000, fee = 15000 * S.pax; return { base, tax, fee, total: base + tax + fee }; };
  const countTo = (el, idr) => { let t0; const f = t => { t0 ??= t; const k = Math.min(1, (t - t0) / 600); el.textContent = fmt(idr * (1 - (1 - k) ** 3), S.cur); if (k < 1) requestAnimationFrame(f); }; requestAnimationFrame(f); };
  const sum = () => {
    const el = $('sum'); if (!S.A) { el.innerHTML = '<p class="empty">Pilih rute untuk melihat ringkasan pesanan.</p>'; return; }
    const b = S.opt && bill();
    const itinerary = S.multi
      ? `<ol class="summary-legs">${S.legs.map(leg => `<li><b>${leg.A.i} → ${leg.B.i}</b><span>${esc(leg.A.m)} ke ${esc(leg.B.m)}</span><small>${dTxt(leg.date)}</small></li>`).join('')}</ol>`
      : `<p class="muted">${esc(S.A.m)} ke ${esc(S.B.m)}</p>`;
    el.innerHTML = `<h3>${S.multi ? `${S.legs.length} penerbangan` : `${S.A.i} → ${S.B.i}`}</h3>${itinerary}
      <dl>${!S.multi ? `<dt>Berangkat</dt><dd>${dTxt(S.date)}</dd>${S.round ? `<dt>Pulang</dt><dd>${dTxt(S.ret)}</dd>` : ''}` : ''}<dt>Penumpang</dt><dd>${S.pax} · ${CLS[S.cls]}</dd><dt>Jarak</dt><dd>${Math.round(S.km).toLocaleString('id-ID')} km</dd>${S.opt ? `<dt>Paket</dt><dd>${S.opt.name}${S.multi ? '' : `, ${S.opt.dep}`}</dd>` : ''}</dl>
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
    const multi = S.trip === 'multi', round = S.trip === 'round';
    const legs = multi
      ? S.legs.map(leg => ({ ...leg, A: air.find(a => a.i === leg.from), B: air.find(a => a.i === leg.to) }))
      : [{ A: air.find(a => a.i === $('fa').value), B: air.find(a => a.i === $('ta').value), date: $('date').value }];
    if (legs.some(leg => !leg.A || !leg.B || leg.A.i === leg.B.i)) return say('Pilih bandara keberangkatan dan tujuan yang berbeda di setiap penerbangan.');
    if (multi && legs.some((leg, index) => !leg.date || leg.date < today || (index > 0 && leg.date < legs[index - 1].date))) return say('Tanggal penerbangan harus valid dan berurutan.');
    if (!multi && round && (!$('ret').value || $('ret').value < $('date').value)) return say('Tanggal pulang harus sama dengan atau setelah tanggal berangkat.');
    Object.assign(S, {
      A: legs[0].A, B: legs[legs.length - 1].B, round, multi, legs,
      date: multi ? legs[0].date : $('date').value, ret: $('ret').value,
      pax: Math.max(1, Math.min(9, +$('pax').value || 1)), cls: $('cls').value, cur: $('cur').value, opt: null
    });
    S.legs.forEach(leg => { leg.km = distanceKm(leg.A, leg.B); });
    setSel('from', S.A.i); setSel('to', S.B.i);
    S.km = S.legs.reduce((total, leg) => total + leg.km, 0);
    if (multi) {
      const fare = (leg, tier) => {
        const price = estimatePrice({ km: leg.km, cls: S.cls, pax: 1, round: false, intl: leg.A.cc !== leg.B.cc });
        const [d1, d2] = estimateDuration(leg.km);
        return { price: tier === 0 ? price.min : tier === 1 ? Math.round((price.min + price.max) / 100000) * 50000 : price.max, duration: tier === 0 ? d2 : tier === 1 ? (d1 + d2) / 2 : d1 };
      };
      S.opts = [
        { name: 'Hemat', tier: 0, perks: ['Bagasi kabin 7 kg', 'Tidak bisa refund'] },
        { name: 'Reguler', tier: 1, perks: ['Bagasi 20 kg', 'Reschedule berbayar'] },
        { name: 'Fleksibel', tier: 2, perks: ['Bagasi 30 kg', 'Refund dan reschedule gratis'] }
      ].map(option => {
        const totals = S.legs.map(leg => fare(leg, option.tier));
        return { ...option, price: totals.reduce((total, item) => total + item.price, 0), dur: totals.reduce((total, item) => total + item.duration, 0) };
      });
    } else {
      const [d1, d2] = estimateDuration(S.km), p = estimatePrice({ km: S.km, cls: S.cls, pax: 1, round, intl: S.A.cc !== S.B.cc });
      S.opts = [
        { name: 'Hemat', dep: '06:30', dur: d2, price: p.min, perks: ['Bagasi kabin 7 kg', 'Tidak bisa refund'] },
        { name: 'Reguler', dep: '12:15', dur: (d1 + d2) / 2, price: Math.round((p.min + p.max) / 100000) * 50000, perks: ['Bagasi 20 kg', 'Reschedule berbayar'] },
        { name: 'Fleksibel', dep: '19:40', dur: d1, price: p.max, perks: ['Bagasi 30 kg', 'Refund dan reschedule gratis'] }
      ];
      S.opts.forEach(option => { option.arr = clock(option.dep, option.dur); });
    }
    $('out').innerHTML = S.opts.map((option, i) => `<button type="button" class="opt" style="--i:${i}" data-i="${i}"><span class="t">${option.name} · ${multi ? `${S.legs.length} segmen` : `${option.dep} → ${option.arr}`}</span><span class="p">${fmt(option.price, S.cur)}</span><small>${hm(option.dur)}${multi ? ' total waktu terbang, seluruh segmen' : ` langsung, per penumpang${round ? ', pulang pergi' : ''}`}</small><span class="perks">${option.perks.map(x => `<span>${x}</span>`).join('')}</span></button>`).join('') + '<small class="muted">Harga dan jam adalah simulasi, bukan jadwal maskapai.</small>';
    $('to2').disabled = true; drawRoute(S.legs.map(({ A, B }) => ({ A, B }))); sum();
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
    $('pay').textContent = 'Bayar ' + fmt(bill().total, S.cur); showPay();
  };
  $('methods').onclick = e => {
    const b = e.target.closest('.method'); if (!b || S.method === b.dataset.m) return;
    S.method = b.dataset.m; $$('.method').forEach(x => x.classList.toggle('sel', x === b)); showPay();
  };
  const confetti = () => {
    const box = $('confetti'), col = ['#1677FF', '#58C8F5', '#63C7A5', '#FFAD5C', '#FFD66B'];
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
    const itinerary = S.multi
      ? `<ol class="tk-multi-list">${S.legs.map((leg, index) => `<li><b>Rute ${index + 1}: ${leg.A.i} → ${leg.B.i}</b><span>${esc(leg.A.m)} ke ${esc(leg.B.m)}</span><small>${dTxt(leg.date)}</small></li>`).join('')}</ol>`
      : `<div class="tk-route"><div><b>${S.A.i}</b><small>${esc(S.A.m)}</small><em>${o.dep}</em></div><div class="tk-line"><i>✈</i></div><div><b>${S.B.i}</b><small>${esc(S.B.m)}</small><em>${o.arr}</em></div></div>`;
    $('ticket').innerHTML = `<div class="ok"><svg viewBox="0 0 56 56" aria-hidden="true"><circle cx="28" cy="28" r="26"/><path d="M16 29l8 8 16-17"/></svg><h2>Pembayaran berhasil</h2><p class="sub">Kode booking <b>${S.code}</b>. Ini simulasi, bukan tiket asli.</p></div>
      <article class="ticket"><header><span>Naviswara · E-ticket</span><b>${S.code}</b></header>
        ${itinerary}
        <dl>${S.multi ? '' : `<dt>Berangkat</dt><dd>${dTxt(S.date)}</dd>${S.round ? `<dt>Pulang</dt><dd>${dTxt(S.ret)}</dd>` : ''}`}<dt>Paket</dt><dd>${o.name}, ${hm(o.dur)}</dd><dt>Kelas</dt><dd>${CLS[S.cls]}</dd><dt>Penumpang</dt><dd>${S.names.map(n => esc(n)).join('<br>')}</dd><dt>Pembayaran</dt><dd>${m}</dd><dt>Total</dt><dd><b>${fmt(b.total, S.cur)}</b></dd></dl></article>
      <div class="nav-row"><button class="btn ghost" type="button" onclick="window.print()">Cetak tiket</button><a class="btn" href="plan-trip.html">Rencanakan lagi</a></div>`;
  };
  sum();
}
