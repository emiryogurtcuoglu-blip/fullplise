// Ölçüye özel plise perde fiyat motoru.
//
// Adet fiyatı = seri taban ücreti + en(m) × boy(m) × seri m² bedeli + montaj farkı
// Satır toplamı = adet fiyatı × adet. Kargo bu hesabın dışındadır.
//
// Üretim ölçüleri mm olarak saklanır; müşterinin girdiği orijinal ölçü ayrıca döner.
//
// Fiyatlar ve ölçü sınırları onaylı listeden gelir (fiyat-listesi-sablonu23.xlsx).

export const CURRENCIES = ['GBP', 'EUR', 'USD'];

// Pazar → giriş formatı, ölçü birimi ve para birimi
export const MARKETS = {
  UK: { currency: 'GBP', unit: 'cm',   labels: ['Width', 'Drop'] },
  NL: { currency: 'EUR', unit: 'mm',   labels: ['Breedte', 'Hoogte'] },
  DE: { currency: 'EUR', unit: 'cm',   labels: ['Breite', 'Höhe'] },
  US: { currency: 'USD', unit: 'inch', labels: ['Width', 'Height'] },
};

// Mağazadaki 4 ana ürün. Fiyatlar: onaylı fiyat listesi (fiyat-listesi-sablonu23.xlsx,
// 12.12.2026). Ölçü sınırları (mm): aynı dosyanın Olculer sayfasından, onaylı.
// base / m2: { GBP, EUR, USD } — birim: para birimi.
// mounts: ürünün montaj tipi ve montaj farkı { GBP, EUR, USD }. Şu an her ürünün
//         tek, sabit bir montajı var ve müşteri seçim yapmaz; fark 0.
// title: Shopify'daki ürün başlığı (eşleştirme için).
const Z = { GBP: 0, EUR: 0, USD: 0 };
export const SERIES = {
  'day-night-pleated-blind': {
    name: 'Day & Night Pleated Blind',
    title: 'Day & Night Pleated Blind - Blackout + Sheer',
    minW: 300, maxW: 2000, minH: 300, maxH: 2800,
    base:  { GBP: 39, EUR: 45, USD: 49 },
    m2:    { GBP: 65, EUR: 75, USD: 85 },
    mounts: { yapis: Z },  // çiftli perde: yapıştırmalı
  },
  'honeycomb-blackout-shade': {
    name: 'No-Drill Honeycomb Blackout Shade',
    title: 'Custom No-Drill Honeycomb Blackout Shade',
    minW: 300, maxW: 1800, minH: 300, maxH: 2600,
    base:  { GBP: 49, EUR: 55, USD: 59 },
    m2:    { GBP: 85, EUR: 99, USD: 109 },
    mounts: { yapis: Z },  // delmesiz: yapıştırmalı
  },
  'pleated-fly-screen-door': {
    name: 'Pleated Fly Screen Door',
    title: 'Pleated Fly Screen Door - Made to Measure',
    minW: 500, maxW: 1600, minH: 1800, maxH: 2600,
    base:  { GBP: 69, EUR: 79, USD: 89 },
    m2:    { GBP: 65, EUR: 75, USD: 85 },
    mounts: { vidali: Z },  // plise sineklik: 4 köşeden vidalı
  },
  'honeycomb-accordion-door': {
    name: 'Honeycomb Accordion Door',
    title: 'Honeycomb Accordion Door - Thermal Insulation',
    minW: 600, maxW: 2400, minH: 1800, maxH: 2800,
    base:  { GBP: 99, EUR: 115, USD: 129 },
    m2:    { GBP: 95, EUR: 109, USD: 119 },
    mounts: { vidali: Z },  // plise kapı: 4 köşeden vidalı
  },
};

// Montaj tiplerinin görünen adları. Fiyat farkı ürün bazında (SERIES[*].mounts).
export const MOUNTS = {
  yapis:  { name: 'Yapıştırmalı' },
  vidali: { name: 'Vidalı (4 köşeden)' },
};

// Montaj verilmezse ürünün tek montajı kullanılır; birden fazla varsa seçim zorunlu.
export function resolveMount(seriesKey, mount) {
  const s = SERIES[seriesKey];
  if (!s) throw new Error('unknown_series');
  if (mount === undefined || mount === null || mount === '') {
    const keys = Object.keys(s.mounts);
    if (keys.length !== 1) throw new Error('mount_required');
    return keys[0];
  }
  if (!MOUNTS[mount]) throw new Error('unknown_mount');
  if (!s.mounts[mount]) throw new Error('unsupported_mount');
  return mount;
}

// Üretim payı yok: ölçü kesilmez, eklenmez, tam mm'ye yuvarlanmaz. Yalnızca
// kayan nokta gürültüsü temizlenir (1/8″ = 3,175 mm; en fazla 3 ondalık).
const exactMm = (n) => Math.round(n * 1000) / 1000;

const FRACTION_EIGHTHS = {
  '⅛': 1, '¼': 2, '⅜': 3, '½': 4, '⅝': 5, '¾': 6, '⅞': 7,
};

/**
 * Kullanıcı girdisini mm'ye çevirir.
 * cm: "45", "45.5", "45,5"  → mm
 * mm: "1200"                → mm (tam sayı)
 * inch: "24⅛", "24 1/8", "24-1/8", "48", "48.0" → 1/8 inç adımına göre mm
 * Geçersizse { ok:false, error } döner.
 */
export function parseDimension(raw, unit) {
  const input = String(raw ?? '').trim();
  if (!input) return { ok: false, error: 'empty' };

  if (unit === 'mm') {
    if (!/^\d+$/.test(input)) return { ok: false, error: 'format' };
    return { ok: true, mm: Number(input), original: input, unit };
  }

  if (unit === 'cm') {
    const norm = input.replace(',', '.');
    if (!/^\d+(\.\d+)?$/.test(norm)) return { ok: false, error: 'format' };
    return { ok: true, mm: exactMm(Number(norm) * 10), original: input, unit };
  }

  if (unit === 'inch') {
    const eighths = parseInchToEighths(input);
    if (eighths === null) return { ok: false, error: 'format' };
    if (eighths === 'step') return { ok: false, error: 'step' };
    const mm = exactMm((eighths / 8) * 25.4);
    return { ok: true, mm, original: input, unit };
  }

  return { ok: false, error: 'unit' };
}

// "24⅛" | "24 1/8" | "24-1/8" | "1/8" | "24" → toplam 1/8 sayısı (tam sayı) veya null
function parseInchToEighths(input) {
  let s = input.replace(/["″”]/g, '').trim();
  let whole = 0;
  let eighths = 0;

  // Unicode kesir: "24⅛" veya "24 ⅛"
  const uni = s.match(/^(\d+(?:\.\d+)?)?\s*([⅛¼⅜½⅝¾⅞])$/);
  if (uni) {
    whole = uni[1] ? Number(uni[1]) : 0;
    eighths = FRACTION_EIGHTHS[uni[2]];
    return Math.round(whole * 8) + eighths;
  }

  // ASCII kesir: "24 1/8", "24-1/8", "1/8"
  const ascii = s.match(/^(?:(\d+)[\s-]+)?(\d+)\/(\d+)$/);
  if (ascii) {
    const num = Number(ascii[2]);
    const den = Number(ascii[3]);
    if (den === 0) return null;
    whole = ascii[1] ? Number(ascii[1]) : 0;
    const frac = num / den;
    // Yalnızca 1/8 katları kabul edilir
    const e = frac * 8;
    if (!Number.isInteger(e)) return 'step';
    return Math.round(whole * 8) + e;
  }

  // Tam ya da ondalıklı inç: "48", "48.0", "48.125"
  if (/^\d+(\.\d+)?$/.test(s)) {
    const e = Number(s) * 8;
    return Number.isInteger(e) ? e : 'step';
  }

  return null;
}

/**
 * Ölçüleri doğrular. w/h mm cinsinden olmalı.
 * Dönüş: { ok:true } veya { ok:false, errors:[...] }
 */
export function validateDimensions(seriesKey, wMm, hMm) {
  const s = SERIES[seriesKey];
  if (!s) return { ok: false, errors: ['unknown_series'] };
  const errors = [];
  if (!Number.isFinite(wMm)) errors.push('width_format');
  else if (wMm < s.minW || wMm > s.maxW) errors.push('width_range');
  if (!Number.isFinite(hMm)) errors.push('height_format');
  else if (hMm < s.minH || hMm > s.maxH) errors.push('height_range');
  return errors.length ? { ok: false, errors } : { ok: true };
}

/** Yuvarlama: kuruş/peni/sent için iki ondalık. */
const round2 = (n) => Math.round((n + Number.EPSILON) * 100) / 100;

/**
 * Tek perde (adet) fiyatı.
 * wMm, hMm: üretim ölçüleri (mm). Alan m² olarak hesaplanır.
 */
export function unitPrice({ series, currency, mount, wMm, hMm }) {
  const s = SERIES[series];
  if (!s) throw new Error('unknown_series');
  if (!CURRENCIES.includes(currency)) throw new Error('unknown_currency');
  const m = resolveMount(series, mount);

  const v = validateDimensions(series, wMm, hMm);
  if (!v.ok) throw new Error(v.errors.join(','));

  const areaM2 = (wMm / 1000) * (hMm / 1000);
  const price =
    s.base[currency] +
    areaM2 * s.m2[currency] +
    s.mounts[m][currency];

  return {
    unit: round2(price),
    areaM2: round2(areaM2),
    currency,
    mount: m,
  };
}

/**
 * Satır toplamı = birim fiyat × adet.
 * qty tam sayı ≥ 1 olmalı.
 */
export function lineTotal({ series, currency, mount, wMm, hMm, qty }) {
  if (!Number.isInteger(qty) || qty < 1) throw new Error('invalid_qty');
  const u = unitPrice({ series, currency, mount, wMm, hMm });
  return { ...u, qty, total: round2(u.unit * qty) };
}

/**
 * Sepet satırı için özet. Ölçü bilgisi (orijinal girdi + mm) üretim için saklanır.
 * Bu özet sepette line item property olarak taşınabilir, ancak fiyat kaynağı değildir.
 */
export function cartLine({ market, series, mount, width, height, qty }) {
  const m = MARKETS[market];
  if (!m) throw new Error('unknown_market');
  const w = parseDimension(width, m.unit);
  const h = parseDimension(height, m.unit);
  if (!w.ok) throw new Error(`width_${w.error}`);
  if (!h.ok) throw new Error(`height_${h.error}`);
  const price = lineTotal({
    series, currency: m.currency, mount, wMm: w.mm, hMm: h.mm, qty,
  });
  return {
    market,
    currency: m.currency,
    series,
    mount,
    production: { widthMm: w.mm, heightMm: h.mm },
    original: { width: w.original, height: h.original, unit: m.unit },
    ...price,
  };
}
