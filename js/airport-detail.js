
const TYPE = { large_airport: 'Bandara besar', medium_airport: 'Bandara menengah', small_airport: 'Bandara kecil' };

function renderPanel(el, a) {
  const type = TYPE[a.t] || a.t;
  el.classList.remove('hidden');
  el.innerHTML = `<div class="airport-detail-card">
    <div class="photo" role="img" aria-label="Ilustrasi bandara ${a.n}">✈</div>
    <div class="airport-description"><h2>${a.n}</h2>
      <dl><dt>IATA / ICAO</dt><dd>${a.i} / ${a.c}</dd>
        <dt>Kota</dt><dd>${a.m}</dd>
        <dt>Negara</dt><dd>${flag(a.cc)} ${ccName(a.cc)}</dd>
        <dt>Jenis</dt><dd>${type}</dd>
        <dt>Koordinat</dt><dd>${a.la.toFixed(4)}, ${a.lo.toFixed(4)}</dd></dl>
      <p>${type} yang melayani ${a.m}, ${ccName(a.cc)}.</p>
    </div>
  </div>`;
}
