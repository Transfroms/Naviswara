/* Navbar KHUSUS index.html. Halaman lain memakai js/navbar.js. Ubah file ini tanpa memengaruhi halaman lain. */
(function () {
  const PAGES = { 'index.html': 'Home', 'plan-trip.html': 'Plan Trip', 'Hotel.html': 'Hotel', 'destinations.html': 'Destinations', 'about.html': 'About' };
  const nav = document.getElementById('nav');
  if (!nav) return;
  const links = Object.entries(PAGES)
    .map(([href, title]) => `<a href="${href}" class="${href === 'index.html' ? 'on' : ''}"${href === 'index.html' ? ' aria-current="page"' : ''}>${title}</a>`)
    .join('');
  nav.innerHTML = `<div class="hn-topbar">
    <b class="hn-brand">Naviswara</b>
    <nav class="hn-links" aria-label="Navigasi utama">${links}</nav>
    <div class="hn-account">
      <button class="hn-account-btn" type="button" aria-label="Buka akun" aria-controls="hn-popup" aria-expanded="false">♙ Akun <span aria-hidden="true">⌄</span></button>
      <div id="hn-popup" class="hn-popup" role="menu" aria-label="Menu akun">
        <a role="menuitem" href="profile.html"><span aria-hidden="true">◉</span> Profile</a>
        <a role="menuitem" href="history.html"><span aria-hidden="true">◷</span> History</a>
        <a role="menuitem" href="settings.html"><span aria-hidden="true">⚙</span> Setting</a>
        <div class="hn-popup-auth"><a role="menuitem" href="login.html">Login</a><a role="menuitem" href="signup.html">Sign up</a></div>
      </div>
    </div>
  </div>`;
  const box = nav.querySelector('.hn-account'), btn = nav.querySelector('.hn-account-btn');
  const setOpen = open => {
    box.classList.toggle('open', open);
    btn.setAttribute('aria-expanded', String(open));
    btn.setAttribute('aria-label', open ? 'Tutup akun' : 'Buka akun');
  };
  btn.onclick = () => setOpen(!box.classList.contains('open'));
  box.querySelectorAll('.hn-popup a').forEach(a => a.onclick = () => setOpen(false));
  document.addEventListener('click', e => { if (!box.contains(e.target)) setOpen(false); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') setOpen(false); });

  // Tinggi navbar nyata, dipakai home.css untuk tinggi peta.
  const setH = () => document.documentElement.style.setProperty('--nav-h', nav.offsetHeight + 'px');
  setH();
  if (window.ResizeObserver) new ResizeObserver(setH).observe(nav); else addEventListener('resize', setH);
})();
