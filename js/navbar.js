/* Navbar untuk semua halaman. Dimuat langsung setelah <header id="nav">, sebelum skrip berat (Leaflet, data bandara). */
(function () {
  const PAGES = { 'index.html': 'Home', 'plan-trip.html': 'Plan Trip', 'Hotel.html': 'Hotel', 'destinations.html': 'Destinations', 'about.html': 'About' };
  const cur = (location.pathname.split('/').pop() || 'index.html').toLowerCase();
  const is = href => href.toLowerCase() === cur;
  const nav = document.getElementById('nav');
  if (!nav) return;
  const pageLinks = Object.entries(PAGES)
    .map(([href, title]) => `<a href="${href}" class="${is(href) ? 'on' : ''}"${is(href) ? ' aria-current="page"' : ''}>${title}</a>`)
    .join('');
  const acc = (href, icon, label) => `<a role="menuitem"${is(href) ? ' class="on" aria-current="page"' : ''} href="${href}"><span aria-hidden="true">${icon}</span> ${label}</a>`;
  nav.innerHTML = `<div class="site-topbar">
    <b>Naviswara</b>
    <nav class="primary-nav" aria-label="Navigasi utama">${pageLinks}</nav>
    <div class="account-menu">
      <button class="account-popup-toggle" type="button" aria-label="Buka akun" aria-controls="account-popup" aria-expanded="false">♙ Akun <span aria-hidden="true">⌄</span></button>
      <div id="account-popup" class="account-popup hidden" role="menu" aria-label="Menu akun">
        ${acc('profile.html', '◉', 'Profile')}${acc('history.html', '◷', 'History')}${acc('settings.html', '⚙', 'Setting')}
        <div class="account-popup-auth">
          <a role="menuitem" href="login.html"${is('login.html') ? ' aria-current="page"' : ''}>Login</a>
          <a role="menuitem" href="signup.html"${is('signup.html') ? ' aria-current="page"' : ''}>Sign up</a>
        </div>
      </div>
    </div>
  </div>`;
  const menu = nav.querySelector('.account-menu'), toggle = nav.querySelector('.account-popup-toggle'), popup = nav.querySelector('.account-popup');
  const setOpen = open => {
    popup.classList.toggle('hidden', !open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Tutup akun' : 'Buka akun');
  };
  toggle.onclick = () => setOpen(popup.classList.contains('hidden'));
  popup.querySelectorAll('a').forEach(a => a.onclick = () => setOpen(false));
  document.addEventListener('click', e => { if (!menu.contains(e.target)) setOpen(false); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') setOpen(false); });

  import('./supabaseClient.js').then(async ({ supabase }) => {
    const { data, error } = await supabase.auth.getSession();
    if (error) throw error;
    const u = data.session && data.session.user;
    if (u && u.email) {
      const nm = (u.user_metadata && u.user_metadata.name) || u.email.split('@')[0];
      toggle.firstChild.textContent = '♙ ' + nm.split(' ')[0] + ' ';
      const authActions = popup.querySelector('.account-popup-auth');
      authActions.classList.add('logged-in');
      authActions.innerHTML = '<a role="menuitem" href="#" id="nv-out">Logout</a>';
      popup.querySelector('#nv-out').onclick = async e => {
        e.preventDefault();
        const { error: signOutError } = await supabase.auth.signOut();
        if (signOutError) {
          console.error('Logout gagal.', signOutError);
          return;
        }
        location.href = 'login.html';
      };
    }
  }).catch(error => console.error('Status login tidak dapat dimuat.', error));

  // Tinggi navbar yang sebenarnya, dipakai CSS agar tinggi peta selalu pas di semua layar.
  const setH = () => document.documentElement.style.setProperty('--nav-h', nav.offsetHeight + 'px');
  setH();
  if (window.ResizeObserver) new ResizeObserver(setH).observe(nav); else addEventListener('resize', setH);
})();
