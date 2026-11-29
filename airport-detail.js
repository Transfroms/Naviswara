
const TYPE = { large_airport: 'Bandara besar', medium_airport: 'Bandara menengah', small_airport: 'Bandara kecil' };

function renderPanel(el, a, onBack) {
  const s = getSel(), type = TYPE[a.t] || a.t;
  el.classList.remove('hidden');
  el.innerHTML = `<div class="card">${onBack ? '<button class="btn alt" id="back">Kembali ke negara</button>' : ''}
    <div class="photo">✈</div><h2>${a.n}</h2><span class="tag">${a.i}</span>
    <dl><dt>IATA / ICAO</dt><dd>${a.i} / ${a.c}</dd><dt>Kota</dt><dd>${a.m}</dd><dt>Negara</dt><dd>${flag(a.cc)} ${ccName(a.cc)}</dd>
    <dt>Jenis</dt><dd>${type}</dd><dt>Koordinat</dt><dd>${a.la.toFixed(4)}, ${a.lo.toFixed(4)}</dd></dl>
    <p>${type} yang melayani ${a.m}.</p>
    <p><b>${s.from === a.i ? 'Dipilih sebagai keberangkatan. ' : ''}${s.to === a.i ? 'Dipilih sebagai tujuan.' : ''}</b></p>
    <button class="btn" data-r="from">Select as Departure</button><button class="btn alt" data-r="to">Select as Destination</button>
    <a class="btn" href="plan-trip.html">Plan this trip</a></div>`;
  el.querySelectorAll('[data-r]').forEach(b => b.onclick = () => { setSel(b.dataset.r, a.i); renderPanel(el, a, onBack); });
  el.querySelector('#back')?.addEventListener('click', onBack);
}
