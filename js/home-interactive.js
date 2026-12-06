/* Interaksi tambahan index.html. Dimuat setelah home-flight-search.js; hanya memakai event dan elemen yang sudah ada. */
(function () {
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const card = $('.flight-search-card'), wrap = $('.map-wrap');
  if (!card || !wrap) return;
  const field = s => document.getElementById('flight-' + s);
  const iata = s => (field(s) && field(s).dataset.iata) || '';
  const box = s => field(s) && field(s).closest('.airport-input');
  const slots = () => ['from', 'to', ...$$('#multi-city-rows .multi-city-row').map(r => r.dataset.slot).sort()];
  const setSlot = s => document.dispatchEvent(new CustomEvent('world-traveler:airport-slot', { detail: s }));
  const shake = el => { if (!el) return; el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake'); };

  const toast = document.createElement('div'); toast.className = 'fs-toast'; toast.setAttribute('role', 'status');
  document.body.append(toast);
  let tt; const say = m => { toast.textContent = m; toast.classList.add('show'); clearTimeout(tt); tt = setTimeout(() => toast.classList.remove('show'), 3200); };

  // 1) Tunjukkan kolom mana yang akan terisi oleh klik berikutnya di peta; setelah terisi, pindah otomatis ke kolom kosong berikutnya.
  const mark = s => { $$('.airport-input').forEach(b => b.classList.remove('is-active')); const b = box(s); if (b) b.classList.add('is-active'); };
  mark('from');
  document.addEventListener('world-traveler:airport-slot', e => mark(e.detail));
  document.addEventListener('world-traveler:countries-ready', () => setTimeout(() => setSlot('from'), 0)); // klik pertama = "Dari"
  document.addEventListener('world-traveler:airport-selected', e => {
    const next = slots().find(s => s !== e.detail.slot && field(s) && !iata(s));
    if (next) setSlot(next);
  });

  // 2) Tombol tukar
  const swap = $('.swap-airports');
  if (swap) swap.addEventListener('click', () => swap.classList.toggle('flipped'));

  // 3) Chip inspirasi: pilih negara tujuan, peta langsung terbang ke sana
  const strip = $('.flight-inspiration');
  if (strip) {
    const chips = document.createElement('span'); chips.className = 'fs-chips';
    chips.innerHTML = [['Bali', 'ID'], ['Kyoto', 'JP'], ['Paris', 'FR'], ['Sydney', 'AU'], ['Dubai', 'AE']]
      .map(([n, cc]) => `<button type="button" data-cc="${cc}">${n}</button>`).join('');
    strip.append(chips);
    if (typeof positionPanelHandle === 'function') positionPanelHandle();
    chips.addEventListener('click', e => {
      const b = e.target.closest('button[data-cc]'); if (!b) return;
      const sel = $('#flight-to-country');
      if (!sel || ![...sel.options].some(o => o.value === b.dataset.cc)) return say('Daftar negara masih dimuat, coba lagi sebentar.');
      sel.value = b.dataset.cc; sel.dispatchEvent(new Event('change', { bubbles: true }));
      say(`Tujuan ${b.textContent}: klik bandara di peta untuk memilih.`);
    });
  }

  // 4) Ringkasan rute: jarak dan estimasi durasi (rumus sama dengan halaman Plan Trip)
  const chip = document.createElement('div'); chip.className = 'route-chip'; chip.setAttribute('aria-live', 'polite');
  wrap.append(chip);
  const hav = (a, b) => {
    const r = Math.PI / 180, dLa = (b.la - a.la) * r, dLo = (b.lo - a.lo) * r;
    return 12742 * Math.asin(Math.sqrt(Math.sin(dLa / 2) ** 2 + Math.cos(a.la * r) * Math.cos(b.la * r) * Math.sin(dLo / 2) ** 2));
  };
  const hm = h => { const m = Math.round(h * 60); return `${Math.floor(m / 60)}j ${m % 60}m`; };
  let last = '';
  setInterval(() => {
    const codes = slots().map(iata).filter(Boolean), key = codes.join('>');
    if (key === last) return; last = key;
    const pts = codes.map(c => (window.AIRPORTS || []).find(a => a.i === c)).filter(Boolean);
    let km = 0; for (let i = 1; i < pts.length; i++) km += hav(pts[i - 1], pts[i]);
    if (pts.length < 2 || km < 1) return chip.classList.remove('show');
    const h = km / 850 + 0.6 * (pts.length - 1);
    chip.innerHTML = `<b>${codes.join(' → ')}</b><span>${Math.round(km).toLocaleString('id-ID')} km · ${hm(h * .92)} – ${hm(h * 1.12)}</span>`;
    chip.classList.add('show');
  }, 400);

  // 5) "Cari penerbangan": jika bandara belum lengkap, beri petunjuk dulu; klik lagi untuk tetap lanjut (halaman berikutnya punya dropdown sendiri)
  const go = $('.flight-submit'); let okUntil = 0;
  if (go) go.addEventListener('click', e => {
    const miss = ['from', 'to'].find(s => !iata(s));
    if (!miss || Date.now() < okUntil) return;
    e.preventDefault(); e.stopImmediatePropagation();
    okUntil = Date.now() + 4000; setSlot(miss); shake(box(miss)); shake(go);
    say(`Bandara ${miss === 'from' ? 'keberangkatan' : 'tujuan'} belum dipilih. Klik marker di peta, atau tekan lagi untuk lanjut.`);
  }, true);
})();
