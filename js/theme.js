/* Memasang tema sebelum halaman tampil (dimuat di <head>). Pengaturan disimpan di localStorage 'nv-theme'. */
(function () {
  const K = 'nv-theme', root = document.documentElement, mq = matchMedia('(prefers-color-scheme: dark)');
  const read = () => { try { return { mode: 'auto', accent: 'blue', motion: 'on', ...JSON.parse(localStorage.getItem(K)) }; } catch { return { mode: 'auto', accent: 'blue', motion: 'on' }; } };
  const apply = t => {
    root.dataset.theme = t.mode === 'dark' || (t.mode === 'auto' && mq.matches) ? 'dark' : 'light';
    root.dataset.accent = t.accent; root.dataset.motion = t.motion;
  };
  window.NVTheme = {
    get: read,
    set(p) {
      const t = { ...read(), ...p };
      try { localStorage.setItem(K, JSON.stringify(t)); } catch { /* abaikan */ }
      root.classList.add('theme-fade'); apply(t); setTimeout(() => root.classList.remove('theme-fade'), 350);
      window.dispatchEvent(new CustomEvent('nv-theme-change', { detail: t }));
      return t;
    }
  };
  apply(read());
  if (mq.addEventListener) mq.addEventListener('change', () => apply(read()));
  addEventListener('storage', e => { if (e.key === K) apply(read()); });
})();
