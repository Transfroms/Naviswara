
// Navbar ada di js/navbar.js (dimuat tepat setelah <header id="nav">).
const init = { home: () => initHome(), explore: () => initExplore(), plan: () => initPlanner() }[document.body.dataset.page];
if (init) Promise.resolve(init()).catch(e => {
  console.error(e);
  const msg = e.message === 'NODATA'
    ? 'Data bandara belum ada. Pilih file <b>airports.json</b> dari folder data: <input type="file" id="imp" accept=".json,.js">'
    : `Gagal memuat: ${e.message}`;
  document.querySelector('main').insertAdjacentHTML('afterbegin', `<p class="empty">${msg}</p>`);
  document.getElementById('imp')?.addEventListener('change', ev => importAirports(ev.target.files[0]));
});
