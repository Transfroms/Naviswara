// Semua parameter dapat dikonfigurasi. Hasilnya SIMULASI, bukan harga tiket real-time.
const CONFIG = {
  speedKmh: 850, overheadH: 0.6,
  baseIDR: 350000,
  tiers: [[1500, 950], [4000, 780], [9000, 650], [Infinity, 560]], // [batas km, IDR per km]
  classMult: { economy: 1, premium: 1.6, business: 3.2, first: 5 },
  intlMult: 1.1, roundTripMult: 1.85, spread: [0.8, 1.35],
  rates: { IDR: 1, USD: 1 / 16500, EUR: 1 / 18000 },
  locale: { IDR: 'id-ID', USD: 'en-US', EUR: 'de-DE' }
};

function distanceKm(a, b) {
  const r = Math.PI / 180, dLa = (b.la - a.la) * r, dLo = (b.lo - a.lo) * r;
  const h = Math.sin(dLa / 2) ** 2 + Math.cos(a.la * r) * Math.cos(b.la * r) * Math.sin(dLo / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
}

function estimateDuration(km) {
  const h = km / CONFIG.speedKmh + CONFIG.overheadH;
  return [h * 0.92, h * 1.12];
}

function estimatePrice({ km, cls, pax, round, intl }) {
  let p = CONFIG.baseIDR, prev = 0;
  for (const [lim, rate] of CONFIG.tiers) { if (km > prev) p += (Math.min(km, lim) - prev) * rate; prev = lim; }
  p *= CONFIG.classMult[cls] * (intl ? CONFIG.intlMult : 1) * (round ? CONFIG.roundTripMult : 1);
  const q = v => Math.round(v / 50000) * 50000, [min, max] = CONFIG.spread.map(s => q(p * s));
  return { min, max, totMin: min * pax, totMax: max * pax };
}

const fmt = (idr, cur) => new Intl.NumberFormat(CONFIG.locale[cur], { style: 'currency', currency: cur, maximumFractionDigits: cur === 'IDR' ? 0 : 2 }).format(idr * CONFIG.rates[cur]);
