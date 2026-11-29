
const PAGES = { 'index.html': 'Home', 'explore.html': 'Explore', 'plan-trip.html': 'Plan Trip', 'destinations.html': 'Destinations', 'about.html': 'About' };
const cur = location.pathname.split('/').pop() || 'index.html';
const nav = document.getElementById('nav');
if (nav) {
  nav.innerHTML = `<nav aria-label="Navigasi utama"><b>Naviswara</b>${Object.entries(PAGES)
    .map(([h, t]) => `<a href="${h}" class="${h === cur ? 'on' : ''}"${h === cur ? ' aria-current="page"' : ''}>${t}</a>`).join('')}</nav>`;
}

const init = { home: () => initHome(), explore: () => initExplore(), plan: () => initPlanner() }[document.body.dataset.page];
if (init) Promise.resolve(init()).catch(e => {
  console.error(e);
  const msg = e.message === 'NODATA'
    ? 'Data bandara belum ada. Pilih file <b>airports.json</b> dari folder data: <input type="file" id="imp" accept=".json,.js">'
    : `Gagal memuat: ${e.message}`;
  document.querySelector('main').insertAdjacentHTML('afterbegin', `<p class="empty">${msg}</p>`);
  document.getElementById('imp')?.addEventListener('change', ev => importAirports(ev.target.files[0]));
});
