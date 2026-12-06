/* Akun mode demo (tanpa server): data tersimpan di localStorage browser ini. Password di-hash (PBKDF2) tetapi ini BUKAN pengganti keamanan server. */
(function () {
  const $ = s => document.querySelector(s), g = id => document.getElementById(id);
  const KU = 'nv-users', KS = 'nv-session', NOCRYPTO = 'Browser tidak mendukung enkripsi. Buka lewat Live Server (localhost).';
  const get = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch { return d; } };
  const users = () => get(KU, {}), saveUsers = u => localStorage.setItem(KU, JSON.stringify(u));
  const me = () => { const s = get(KS, null), u = s && users()[s.email]; return u ? { email: s.email, ...u } : null; };
  const setSession = (email, name) => localStorage.setItem(KS, JSON.stringify({ email, name }));
  const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt() + ';');
  const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
  const kdf = async (pw, salt) => {
    const enc = new TextEncoder(), k = await crypto.subtle.importKey('raw', enc.encode(pw), 'PBKDF2', false, ['deriveBits']);
    return hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', salt: enc.encode(salt), iterations: 150000, hash: 'SHA-256' }, k, 256));
  };
  const newSalt = () => hex(crypto.getRandomValues(new Uint8Array(16)));
  const score = p => (p.length >= 8) + (/[a-z]/.test(p) && /[A-Z]/.test(p)) + /\d/.test(p) + /[^\w\s]/.test(p);
  const initials = n => n.trim().split(/\s+/).map(w => w[0]).slice(0, 2).join('').toUpperCase();
  const nextUrl = () => { const n = new URLSearchParams(location.search).get('next'); return /^[\w-]+\.html$/.test(n || '') ? n : 'profile.html'; };

  const toast = document.createElement('div'); toast.className = 'acc-toast'; toast.setAttribute('role', 'status'); document.body.append(toast);
  let tt; const say = m => { toast.textContent = m; toast.classList.add('show'); clearTimeout(tt); tt = setTimeout(() => toast.classList.remove('show'), 2800); };
  const shake = el => { el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake'); };
  const fail = (f, m) => { g('err').textContent = m; shake(f); };
  const btn = f => f.querySelector('button[type=submit]');
  const busy = (f, on) => { btn(f).disabled = on; btn(f).classList.toggle('busy', on); };
  const done = (f, msg, url) => { const b = btn(f); b.classList.remove('busy'); b.classList.add('success'); b.textContent = '✓ ' + msg; setTimeout(() => location.href = url, 800); };
  const pwToggle = f => f.querySelectorAll('.pw-toggle').forEach(b => b.onclick = () => { const i = b.previousElementSibling, show = i.type === 'password'; i.type = show ? 'text' : 'password'; b.textContent = show ? 'Sembunyi' : 'Lihat'; });

  function login() {
    if (me()) return location.replace('profile.html');
    const f = g('login-form'); pwToggle(f);
    f.onsubmit = async e => {
      e.preventDefault(); g('err').textContent = '';
      const email = g('email').value.trim().toLowerCase(), pw = g('password').value;
      if (!/^\S+@\S+\.\S+$/.test(email) || !pw) return fail(f, 'Isi email dan password dengan benar.');
      busy(f, true);
      try {
        const u = users()[email];
        if (!u || (await kdf(pw, u.salt)) !== u.hash) { busy(f, false); return fail(f, 'Email atau password salah.'); }
        setSession(email, u.name); done(f, 'Berhasil masuk', nextUrl());
      } catch { busy(f, false); fail(f, NOCRYPTO); }
    };
  }

  function signup() {
    if (me()) return location.replace('profile.html');
    const f = g('signup-form'); pwToggle(f);
    const LAB = ['Minimal 8 karakter', 'Lemah', 'Cukup', 'Kuat', 'Sangat kuat'];
    g('password').oninput = () => { const p = g('password').value, s = p.length < 8 ? 0 : Math.max(1, score(p) - 1); g('meter').dataset.s = s; g('meter-label').textContent = LAB[s]; };
    f.onsubmit = async e => {
      e.preventDefault(); g('err').textContent = '';
      const name = g('name').value.trim(), email = g('email').value.trim().toLowerCase(), pw = g('password').value;
      if (name.length < 2) return fail(f, 'Nama minimal 2 karakter.');
      if (!/^\S+@\S+\.\S+$/.test(email)) return fail(f, 'Format email belum benar.');
      if (pw.length < 8) return fail(f, 'Password minimal 8 karakter.');
      if (pw !== g('confirm').value) return fail(f, 'Konfirmasi password tidak sama.');
      if (users()[email]) return fail(f, 'Email sudah terdaftar. Silakan login.');
      busy(f, true);
      try {
        const salt = newSalt(), all = users();
        all[email] = { name, phone: '', city: '', salt, hash: await kdf(pw, salt), joined: Date.now(), prefs: {} };
        saveUsers(all); setSession(email, name); done(f, 'Akun dibuat', 'profile.html');
      } catch { busy(f, false); fail(f, NOCRYPTO); }
    };
  }

  function profile() {
    const u = me(); if (!u) return;
    const sel = get('wt-selection', {});
    g('acct').innerHTML = `<section class="card hero"><div class="avatar">${esc(initials(u.name))}</div><div class="hero-t"><h1>${esc(u.name)}</h1><p>${esc(u.email)}</p><span class="tag">Bergabung ${new Date(u.joined).toLocaleDateString('id-ID', { month: 'long', year: 'numeric' })}</span></div><button class="btn ghost" id="logout" type="button">Logout</button></section>
      <div class="acc-grid">
        <section class="card"><h2>Data diri</h2><form class="account-form wide" id="pf"><label>Nama<input id="p-name" required minlength="2" value="${esc(u.name)}"></label><label>Telepon<input id="p-phone" type="tel" pattern="[0-9+ ]{8,16}" title="8 sampai 16 angka" value="${esc(u.phone || '')}" placeholder="0812 3456 7890"></label><label>Kota asal<input id="p-city" value="${esc(u.city || '')}" placeholder="Contoh: Jakarta"></label><button class="btn" type="submit">Simpan</button></form></section>
        <section class="card"><h2>Ubah password</h2><form class="account-form wide" id="pw"><label>Password saat ini<input id="pw-cur" type="password" autocomplete="current-password" required></label><label>Password baru<input id="pw-new" type="password" autocomplete="new-password" minlength="8" required></label><label>Ulangi password baru<input id="pw-cf" type="password" autocomplete="new-password" required></label><button class="btn" type="submit">Perbarui</button></form></section>
      </div>
      ${sel.from && sel.to ? `<section class="card last"><div><small>Rute terakhir</small><b>${esc(sel.from)} → ${esc(sel.to)}</b></div><a class="account-primary" href="plan-trip.html">Lanjutkan</a></section>` : ''}`;
    g('logout').onclick = () => { localStorage.removeItem(KS); location.href = 'login.html'; };
    g('pf').onsubmit = e => {
      e.preventDefault(); const name = g('p-name').value.trim(), all = users();
      Object.assign(all[u.email], { name, phone: g('p-phone').value.trim(), city: g('p-city').value.trim() });
      saveUsers(all); setSession(u.email, name);
      $('.hero h1').textContent = name; $('.avatar').textContent = initials(name); say('Perubahan tersimpan.');
    };
    g('pw').onsubmit = async e => {
      e.preventDefault(); const nw = g('pw-new').value;
      if (nw.length < 8) return say('Password baru minimal 8 karakter.');
      if (nw !== g('pw-cf').value) return say('Konfirmasi password tidak sama.');
      try {
        if ((await kdf(g('pw-cur').value, u.salt)) !== u.hash) return say('Password saat ini salah.');
        const salt = newSalt(), hash = await kdf(nw, salt), all = users();
        Object.assign(all[u.email], { salt, hash }); saveUsers(all); u.salt = salt; u.hash = hash;
        g('pw').reset(); say('Password diperbarui.');
      } catch { say(NOCRYPTO); }
    };
  }

  function settings() {
    const u = me(), T = window.NVTheme ? NVTheme.get() : { mode: 'auto', accent: 'blue', motion: 'on' };
    const MODES = [['light', 'Terang'], ['dark', 'Gelap'], ['auto', 'Otomatis']];
    const ACC = [['blue', 'Biru laut', '#117c86'], ['green', 'Hijau', '#168767'], ['violet', 'Ungu', '#7057c8'], ['orange', 'Oranye', '#d97832'], ['pink', 'Merah muda', '#c94c78']];
    const swt = (id, t, on) => `<label class="sw"><span>${t}</span><input type="checkbox" id="${id}"${on ? ' checked' : ''}><i></i></label>`;
    const look = `<section class="card"><h2>Tampilan</h2><p class="acc-sub">Berlaku di semua halaman pada browser ini, tanpa perlu login.</p>
      <h3 class="sub-h">Tema</h3><div class="mode-grid" id="modes">${MODES.map(([m, t]) => `<button type="button" class="mode${T.mode === m ? ' sel' : ''}" data-m="${m}" aria-pressed="${T.mode === m}"><i></i>${t}</button>`).join('')}</div>
      <h3 class="sub-h">Warna aksen</h3><div class="swatches" id="swatches">${ACC.map(([k, t, c]) => `<button type="button" class="swatch${T.accent === k ? ' sel' : ''}" data-a="${k}" style="--c:${c}" aria-label="${t}" title="${t}" aria-pressed="${T.accent === k}"></button>`).join('')}</div>
      ${swt('s-motion', 'Kurangi animasi', T.motion === 'reduce')}</section>`;
    const p = { cur: 'IDR', cls: 'economy', pax: 1, promo: true, remind: true, ...(u && u.prefs) };
    const opt = (arr, v) => arr.map(([val, t]) => `<option value="${val}"${val === v ? ' selected' : ''}>${t}</option>`).join('');
    const mem = u ? `<div id="member-prefs">
      <section class="card"><h2>Preferensi perjalanan</h2><p class="acc-sub">Dipakai sebagai isian awal di halaman Plan Trip.</p>
        <div class="row3"><label>Mata uang<select id="s-cur" class="field">${opt([['IDR', 'IDR'], ['USD', 'USD'], ['EUR', 'EUR']], p.cur)}</select></label>
        <label>Kelas<select id="s-cls" class="field">${opt([['economy', 'Economy'], ['premium', 'Premium Economy'], ['business', 'Business'], ['first', 'First Class']], p.cls)}</select></label>
        <label>Penumpang<input id="s-pax" class="field" type="number" min="1" max="9" value="${p.pax}"></label></div></section>
      <section class="card"><h2>Notifikasi</h2>${swt('s-promo', 'Info promo dan penawaran', p.promo)}${swt('s-remind', 'Pengingat perjalanan', p.remind)}<p class="acc-sub" style="margin:12px 0 0">Disimpan di browser ini. Belum ada email yang dikirim.</p></section>
      <section class="card danger-zone"><h2>Zona berbahaya</h2><p class="acc-sub">Menghapus akun menghapus semua data akun ini dari browser.</p><button class="btn danger" id="del" type="button">Hapus akun</button></section></div>`
      : `<section class="card account-empty"><div class="account-empty-icon" aria-hidden="true">⚙</div><h2>Login untuk preferensi perjalanan</h2><p>Mata uang, kelas, dan jumlah penumpang bawaan tersimpan per akun.</p><div class="account-actions"><a class="account-primary" href="login.html?next=settings.html">Login</a><a class="account-secondary" href="signup.html">Buat akun</a></div></section>`;
    g('acct').innerHTML = `<h1>Setting</h1><p class="account-intro">Perubahan tersimpan otomatis.</p>${look}${mem}`;
    const pick = (box, attr, key) => { g(box).onclick = e => { const b = e.target.closest('button'); if (!b) return; NVTheme.set({ [key]: b.dataset[attr] }); [...g(box).children].forEach(x => { x.classList.toggle('sel', x === b); x.setAttribute('aria-pressed', x === b); }); }; };
    if (window.NVTheme) { pick('modes', 'm', 'mode'); pick('swatches', 'a', 'accent'); g('s-motion').onchange = e => NVTheme.set({ motion: e.target.checked ? 'reduce' : 'on' }); }
    if (!u) return;
    g('member-prefs').onchange = () => {
      const all = users(); if (!all[u.email]) return;
      all[u.email].prefs = { cur: g('s-cur').value, cls: g('s-cls').value, pax: Math.max(1, Math.min(9, +g('s-pax').value || 1)), promo: g('s-promo').checked, remind: g('s-remind').checked };
      saveUsers(all); say('Tersimpan.');
    };
    let armed = 0;
    g('del').onclick = () => {
      if (Date.now() > armed) { armed = Date.now() + 4000; g('del').textContent = 'Klik lagi untuk menghapus'; return setTimeout(() => { g('del').textContent = 'Hapus akun'; }, 4000); }
      const all = users(); delete all[u.email]; saveUsers(all); localStorage.removeItem(KS); location.href = 'signup.html';
    };
  }

  ({ login, signup, profile, settings })[document.body.dataset.acct]?.();
})();
