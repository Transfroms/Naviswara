const flightCard = document.querySelector('.flight-search-card');
const dateInputs = flightCard.querySelectorAll('input[type="date"]');
let activeAirportSlot = 'to';
let availableCountries = [];
const multiCityDestinations = document.getElementById('multi-city-destinations');
const multiCityRows = document.getElementById('multi-city-rows');
const addDestinationButton = document.getElementById('add-destination');
const updateAddDestinationButton = () => {
  const isMultiCity = !multiCityDestinations.classList.contains('hidden');
  const reachedLimit = multiCityRows.children.length >= 2;
  addDestinationButton.classList.toggle('hidden', !isMultiCity || reachedLimit);
};
const today = new Date();
const dateString = date => {
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 10);
};

dateInputs[0].min = dateString(today);
dateInputs[0].value = dateString(new Date(today.getTime() + 86400000));
dateInputs[1].min = dateInputs[0].value;
dateInputs[1].value = dateString(new Date(today.getTime() + 3 * 86400000));
dateInputs[0].onchange = () => { dateInputs[1].min = dateInputs[0].value; };

flightCard.querySelector('.return-date').classList.add('hidden');
const panelHandle = document.querySelector('.flight-panel-handle');
const panelHandleLabel = panelHandle.querySelector('.flight-panel-label');
const positionPanelHandle = () => {
  const collapsed = flightCard.classList.contains('collapsed');
  const collapsedOffset = window.matchMedia('(max-width: 600px)').matches ? 12 : 8;
  const top = flightCard.offsetTop + (collapsed ? collapsedOffset : flightCard.offsetHeight);
  panelHandle.style.top = `${top}px`;
};
const setFlightCardCollapsed = collapsed => {
  flightCard.classList.toggle('collapsed', collapsed);
  panelHandle.classList.toggle('collapsed', collapsed);
  panelHandle.setAttribute('aria-label', collapsed ? 'Buka panel pencarian' : 'Ciutkan panel pencarian');
  panelHandleLabel.textContent = collapsed ? 'Tekan ini Untuk Memesan' : 'Tekan kembali untuk menutup';
  positionPanelHandle();
};
window.addEventListener('resize', positionPanelHandle);
setFlightCardCollapsed(flightCard.classList.contains('collapsed'));
const closeFlightCard = () => setFlightCardCollapsed(true);
document.addEventListener('click', event => {
  if (suppressDragClick) {
    suppressDragClick = false;
    return;
  }
  if (flightCard.classList.contains('collapsed') || flightCard.contains(event.target)) return;
  if (!event.target.closest('#map')) return;
  if (event.target.closest('.leaflet-marker-icon')) return;
  closeFlightCard();
});
let dragStartY = null;
let suppressDragClick = false;
flightCard.addEventListener('pointerdown', event => {
  if (event.target.closest('button, input, select, a')) return;
  dragStartY = event.clientY;
});
panelHandle.addEventListener('pointerdown', event => { dragStartY = event.clientY; });
panelHandle.onclick = () => {
  if (suppressDragClick) return;
  setFlightCardCollapsed(!flightCard.classList.contains('collapsed'));
};
document.addEventListener('pointerup', event => {
  if (dragStartY !== null && event.clientY - dragStartY > 70) {
    setFlightCardCollapsed(!flightCard.classList.contains('collapsed'));
    suppressDragClick = true;
    setTimeout(() => { suppressDragClick = false; }, 0);
  }
  dragStartY = null;
});
flightCard.querySelector('.swap-airports').onclick = () => {
  const from = document.getElementById('flight-from');
  const to = document.getElementById('flight-to');
  [from.value, to.value] = [to.value, from.value];
  [from.dataset.iata, to.dataset.iata] = [to.dataset.iata, from.dataset.iata];
  const fromName = from.parentElement.querySelector('small');
  const toName = to.parentElement.querySelector('small');
  [fromName.textContent, toName.textContent] = [toName.textContent, fromName.textContent];
  const fromCountry = document.getElementById('flight-from-country');
  const toCountry = document.getElementById('flight-to-country');
  [fromCountry.value, toCountry.value] = [toCountry.value, fromCountry.value];
  if (from.dataset.iata && to.dataset.iata) {
    setSel('from', from.dataset.iata);
    setSel('to', to.dataset.iata);
    document.dispatchEvent(new CustomEvent('world-traveler:route-swapped', {
      detail: { from: from.dataset.iata, to: to.dataset.iata }
    }));
  }
};
flightCard.querySelectorAll('[data-trip]').forEach(button => {
  button.onclick = () => {
    const mode = button.dataset.trip;
    flightCard.querySelectorAll('[data-trip]').forEach(option => option.classList.toggle('selected', option === button));
    flightCard.querySelector('.flight-fields').classList.toggle('one-way', mode !== 'round');
    flightCard.querySelector('.return-date').classList.toggle('hidden', mode !== 'round');
    multiCityDestinations.classList.toggle('hidden', mode !== 'multi');
    updateAddDestinationButton();
    document.dispatchEvent(new CustomEvent('world-traveler:trip-mode', { detail: mode }));
    positionPanelHandle();
  };
});

const populateCountryOptions = select => {
  availableCountries.forEach(country => {
    const option = document.createElement('option');
    option.value = country.code;
    option.textContent = `${country.flag} ${country.name}`;
    select.append(option);
  });
};
const configureCountrySelect = select => {
  const slot = select.dataset.slot || (select.id === 'flight-from-country' ? 'from' : 'to');
  select.dataset.slot = slot;
  const setActiveSlot = () => {
    activeAirportSlot = slot;
    document.dispatchEvent(new CustomEvent('world-traveler:airport-slot', { detail: activeAirportSlot }));
  };
  select.onfocus = setActiveSlot;
  document.getElementById(`flight-${slot}`).onfocus = setActiveSlot;
  select.onchange = () => {
    setActiveSlot();
    const airportField = document.getElementById(`flight-${slot}`);
    airportField.value = '';
    airportField.dataset.iata = '';
    airportField.parentElement.querySelector('small').textContent = 'Klik bandara di peta untuk memilih';
    if (select.value) setFlightCardCollapsed(true);
    document.dispatchEvent(new CustomEvent('world-traveler:country-selected', { detail: { cc: select.value, slot } }));
  };
};
document.querySelectorAll('.flight-country').forEach(configureCountrySelect);

addDestinationButton.onclick = () => {
  if (multiCityRows.children.length >= 2) return;
  const usedDestinations = new Set([...multiCityRows.children].map(row => Number(row.dataset.slot.slice(3))));
  let destinationNumber = 2;
  while (usedDestinations.has(destinationNumber)) destinationNumber++;
  const slot = `to-${destinationNumber}`;
  const row = document.createElement('div');
  row.className = 'multi-city-row';
  row.dataset.slot = slot;
  row.innerHTML = `<div class="multi-city-row-heading"><strong>Tujuan ${destinationNumber}</strong><button class="remove-destination" type="button" aria-label="Hapus tujuan ${destinationNumber}">×</button></div>
    <label class="multi-city-field multi-city-country">Negara tujuan
      <select id="flight-${slot}-country" class="flight-country" data-slot="${slot}" aria-label="Negara tujuan ${destinationNumber}"><option value="">Pilih negara</option></select>
    </label>
    <div class="multi-city-field multi-city-airport">
      <span class="multi-city-label">Bandara tujuan</span>
      <span class="airport-input"><span aria-hidden="true">✈</span><input id="flight-${slot}" aria-label="Bandara tujuan ${destinationNumber}" readonly><small>Klik bandara di peta untuk memilih</small></span>
    </div>
    <label class="multi-city-field multi-city-date">Tanggal berangkat
      <span class="date-field"><span aria-hidden="true">▣</span><input type="date" aria-label="Tanggal tujuan ${destinationNumber}" min="${dateInputs[0].min}"></span>
    </label>`;
  const nextRow = [...multiCityRows.children].find(existing => Number(existing.dataset.slot.slice(3)) > destinationNumber);
  multiCityRows.insertBefore(row, nextRow || null);
  const countrySelect = row.querySelector('.flight-country');
  populateCountryOptions(countrySelect);
  configureCountrySelect(countrySelect);
  row.querySelector('.remove-destination').onclick = () => {
    if (activeAirportSlot === slot) {
      activeAirportSlot = 'to';
      document.dispatchEvent(new CustomEvent('world-traveler:airport-slot', { detail: activeAirportSlot }));
    }
    document.dispatchEvent(new CustomEvent('world-traveler:airport-slot-cleared', { detail: slot }));
    row.remove();
    updateAddDestinationButton();
    positionPanelHandle();
  };
  updateAddDestinationButton();
  positionPanelHandle();
};

document.addEventListener('world-traveler:countries-ready', event => {
  availableCountries = [...event.detail].sort((a, b) => a.name.localeCompare(b.name));
  document.querySelectorAll('.flight-country').forEach(populateCountryOptions);
});

document.addEventListener('world-traveler:airport-selected', event => {
  const { airport, slot } = event.detail;
  const field = document.getElementById(`flight-${slot}`);
  field.value = `${airport.m} (${airport.i})`;
  field.dataset.iata = airport.i;
  field.parentElement.querySelector('small').textContent = airport.n;
  document.getElementById(`flight-${slot}-country`).value = airport.cc;
  setFlightCardCollapsed(false);
});
