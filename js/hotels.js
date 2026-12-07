const hotelForm = document.getElementById('hotel-search-form');
const hotelCountry = document.getElementById('hotel-country');
const hotelLocation = document.getElementById('hotel-location');
const hotelCheckin = document.getElementById('hotel-checkin');
const hotelCheckout = document.getElementById('hotel-checkout');
try {
  const selection = JSON.parse(localStorage.getItem('wt-selection') || '{}');
  if (selection.hotelDestination) {
    hotelCountry.value = selection.hotelDestination.country || '';
    hotelLocation.value = selection.hotelDestination.city || '';
  }
} catch (error) {
  console.warn('Tujuan hotel tersimpan tidak dapat dibaca.', error);
}
const localDate = date => {
  const adjusted = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return adjusted.toISOString().slice(0, 10);
};

const today = localDate(new Date());
hotelCheckin.min = today;
hotelCheckout.min = today;
hotelCheckin.addEventListener('change', () => {
  hotelCheckout.min = hotelCheckin.value || today;
  if (hotelCheckout.value && hotelCheckout.value <= hotelCheckin.value) hotelCheckout.value = '';
  hotelCheckout.setCustomValidity('');
});
hotelCheckout.addEventListener('change', () => {
  hotelCheckout.setCustomValidity(
    hotelCheckin.value && hotelCheckout.value <= hotelCheckin.value
      ? 'Tanggal check-out harus setelah check-in.'
      : ''
  );
});
hotelForm.addEventListener('submit', event => {
  event.preventDefault();
  if (hotelCheckout.value <= hotelCheckin.value) {
    hotelCheckout.setCustomValidity('Tanggal check-out harus setelah check-in.');
    hotelCheckout.reportValidity();
    return;
  }
  const search = new URL('https://www.traveloka.com/en-id/hotel/search');
  search.searchParams.set('q', `${hotelLocation.value.trim()}, ${hotelCountry.value.trim()}`);
  search.searchParams.set('checkInDate', hotelCheckin.value);
  search.searchParams.set('checkOutDate', hotelCheckout.value);
  search.searchParams.set('numOfAdults', document.getElementById('hotel-guests').value);
  search.searchParams.set('numOfRooms', '1');
  window.location.assign(search.toString());
});
