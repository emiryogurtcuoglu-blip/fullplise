import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  parseDimension, unitPrice, lineTotal, cartLine, validateDimensions,
} from './plise-pricing.mjs';

// ---------- ölçü ayrıştırma ----------

test('cm girdisi mm\'ye çevrilir ve orijinali korunur', () => {
  const r = parseDimension('45,5', 'cm');
  assert.equal(r.ok, true);
  assert.equal(r.mm, 455);
  assert.equal(r.original, '45,5');
});

test('mm girdisi tam sayı olmalı', () => {
  assert.equal(parseDimension('1200', 'mm').mm, 1200);
  assert.equal(parseDimension('1200.5', 'mm').ok, false);
});

test('inç: 24⅛ → 612,775 mm (yuvarlama yok)', () => {
  const r = parseDimension('24⅛', 'inch');
  assert.equal(r.ok, true);
  assert.equal(r.mm, 612.775);
  assert.equal(r.original, '24⅛');
});

test('inç: 24 1/8 ve 48 aynı sonucu verir', () => {
  assert.equal(parseDimension('24 1/8', 'inch').mm, 612.775);
  assert.equal(parseDimension('48', 'inch').mm, 1219.2);
});

test('inç: 1/16 ve diğer adım dışı değerler reddedilir', () => {
  assert.deepEqual(parseDimension('24 1/16', 'inch'), { ok: false, error: 'step' });
  assert.deepEqual(parseDimension('48.1', 'inch'), { ok: false, error: 'step' });
});

test('boş ve bozuk girdi reddedilir', () => {
  assert.equal(parseDimension('', 'cm').error, 'empty');
  assert.equal(parseDimension('abc', 'cm').error, 'format');
  assert.equal(parseDimension('5/0', 'inch').ok, false);
});

// ---------- sınırlar ----------

test('ölçü sınırları seriye göre doğrulanır', () => {
  assert.equal(validateDimensions('day-night-pleated-blind', 300, 300).ok, true);
  assert.deepEqual(validateDimensions('day-night-pleated-blind', 299, 300), { ok: false, errors: ['width_range'] });
  assert.deepEqual(validateDimensions('honeycomb-blackout-shade', 1900, 2700),
    { ok: false, errors: ['width_range', 'height_range'] });
});

// ---------- fiyat formülü ----------

test('fiyat formülü: taban + en×boy×m² + montaj farkı', () => {
  // Day & Night, GBP: 39 + 1.0 × 1.0 × 65 + 0 = 104
  const u = unitPrice({ series: 'day-night-pleated-blind', currency: 'GBP', wMm: 1000, hMm: 1000 });
  assert.equal(u.unit, 104);
  assert.equal(u.areaM2, 1);
});

test('montaj seçilmez: her ürün kendi sabit montajını kullanır', () => {
  const cases = {
    'day-night-pleated-blind': 'yapis',
    'honeycomb-blackout-shade': 'yapis',
    'pleated-fly-screen-door': 'vidali',
    'honeycomb-accordion-door': 'vidali',
  };
  for (const [series, mount] of Object.entries(cases)) {
    const u = unitPrice({ series, currency: 'GBP', wMm: 900, hMm: 2000 });
    assert.equal(u.mount, mount, series);
  }
  // Açıkça doğru montaj verilirse aynı fiyat
  const a = unitPrice({ series: 'day-night-pleated-blind', currency: 'EUR', wMm: 600, hMm: 1200 });
  const b = unitPrice({ series: 'day-night-pleated-blind', currency: 'EUR', mount: 'yapis', wMm: 600, hMm: 1200 });
  assert.equal(a.unit, b.unit);
});

// ---------- kabul: örnek ölçüler üç pazarda ----------

const SAMPLES_CM = [[45, 100], [60, 120], [90, 150], [120, 120]];
const MARKET_CFG = [
  { market: 'UK', currency: 'GBP', fmt: (cm) => String(cm) },
  { market: 'NL', currency: 'EUR', fmt: (cm) => String(cm * 10) },
  { market: 'DE', currency: 'EUR', fmt: (cm) => String(cm) },
  { market: 'US', currency: 'USD', fmt: (cm) => String(Math.round(cm / 2.54 * 8) / 8) },
];

for (const cfg of MARKET_CFG) {
  for (const [w, h] of SAMPLES_CM) {
    test(`${cfg.market} ${w}×${h} cm örneği cartLine ile hesaplanır`, () => {
      const line = cartLine({
        market: cfg.market, series: 'day-night-pleated-blind',
        width: cfg.fmt(w), height: cfg.fmt(h), qty: 2,
      });
      assert.equal(line.currency, cfg.currency);
      // Üretim ölçüsü mm: cm girdisinde tam sayı mm, inçte yuvarlanmış
      const expectW = Math.round(w * 10);
      const expectH = Math.round(h * 10);
      assert.ok(Math.abs(line.production.widthMm - expectW) <= 2, `w ${line.production.widthMm}`);
      assert.ok(Math.abs(line.production.heightMm - expectH) <= 2, `h ${line.production.heightMm}`);
      // Satır = birim × adet
      assert.equal(line.total, Math.round(line.unit * 2 * 100) / 100);
    });
  }
}

test('24⅛″ × 48″ US örneği', () => {
  const line = cartLine({
    market: 'US', series: 'honeycomb-blackout-shade', mount: 'yapis',
    width: '24⅛', height: '48', qty: 1,
  });
  assert.equal(line.currency, 'USD');
  assert.equal(line.production.widthMm, 612.775);
  assert.equal(line.production.heightMm, 1219.2);
  assert.deepEqual(line.original, { width: '24⅛', height: '48', unit: 'inch' });
  // Honeycomb Blackout Shade USD: 59 + (0.612775 × 1.2192) m² × 109 = 140.43
  const expected = 59 + (0.612775 * 1.2192) * 109;
  assert.equal(line.unit, Math.round(expected * 100) / 100);
});

// ---------- adet ve birden fazla satır ----------

test('adet değişince satır toplamı güncellenir, birim fiyat sabit kalır', () => {
  const a = lineTotal({ series: 'day-night-pleated-blind', currency: 'USD', wMm: 900, hMm: 1500, qty: 1 });
  const b = lineTotal({ series: 'day-night-pleated-blind', currency: 'USD', wMm: 900, hMm: 1500, qty: 3 });
  assert.equal(a.unit, b.unit);
  assert.equal(b.total, Math.round(a.unit * 3 * 100) / 100);
});

test('farklı ölçüler ayrı satırlar olarak kalır', () => {
  const l1 = cartLine({ market: 'UK', series: 'day-night-pleated-blind', width: '45', height: '100', qty: 1 });
  const l2 = cartLine({ market: 'UK', series: 'day-night-pleated-blind', width: '90', height: '150', qty: 1 });
  assert.notEqual(l1.unit, l2.unit);
  assert.notEqual(l1.production.widthMm, l2.production.widthMm);
});

// ---------- geçersiz senaryolar ----------

test('geçersiz adet (0, kesir, negatif) reddedilir', () => {
  for (const qty of [0, -1, 1.5, NaN]) {
    assert.throws(() => lineTotal({ series: 'day-night-pleated-blind', currency: 'GBP', wMm: 800, hMm: 800, qty }), /invalid_qty/);
  }
});

test('sınır dışı ölçü fiyat üretmez', () => {
  assert.throws(() => cartLine({ market: 'UK', series: 'honeycomb-blackout-shade', mount: 'yapis', width: '250', height: '100', qty: 1 }), /width_range/);
});

test('geçersiz inç girdisi cartLine\'da hata verir', () => {
  assert.throws(() => cartLine({ market: 'US', series: 'day-night-pleated-blind', width: '24 1/16', height: '48', qty: 1 }), /width_step/);
});

test('bilinmeyen pazar, seri veya montaj reddedilir', () => {
  assert.throws(() => cartLine({ market: 'FR', series: 'day-night-pleated-blind', width: '1', height: '1', qty: 1 }), /unknown_market/);
  assert.throws(() => unitPrice({ series: 'x', currency: 'GBP', wMm: 800, hMm: 800 }), /unknown_series/);
  assert.throws(() => unitPrice({ series: 'day-night-pleated-blind', currency: 'GBP', mount: 'yok', wMm: 800, hMm: 800 }), /unknown_mount/);
});

// ---------- Almanya ve kapı ürünleri ----------

test('DE pazarı: Breite × Höhe, cm, EUR', () => {
  const line = cartLine({ market: 'DE', series: 'day-night-pleated-blind', width: '60', height: '120', qty: 1 });
  assert.equal(line.currency, 'EUR');
  assert.deepEqual(line.production, { widthMm: 600, heightMm: 1200 });
  assert.deepEqual(line.original, { width: '60', height: '120', unit: 'cm' });
});

test('kapı ürünleri pencere ölçülerini reddeder, kapı ölçüsünü kabul eder', () => {
  assert.throws(() => cartLine({ market: 'UK', series: 'pleated-fly-screen-door', width: '45', height: '100', qty: 1 }), /width_range/);
  const ok = cartLine({ market: 'UK', series: 'honeycomb-accordion-door', width: '90', height: '210', qty: 1 });
  // 99 + 0.9 × 2.1 × 95 + 0 = 278.55 (vidalı, fark yok)
  assert.equal(ok.unit, 278.55);
  assert.equal(ok.mount, 'vidali');
});

test('ürünün desteklemediği montaj tipi reddedilir', () => {
  // Perde/Honeycomb yalnızca yapıştırmalı; kapı/sineklik yalnızca vidalı
  assert.throws(() => unitPrice({ series: 'honeycomb-blackout-shade', currency: 'GBP', mount: 'vidali', wMm: 800, hMm: 800 }), /unsupported_mount/);
  assert.throws(() => unitPrice({ series: 'pleated-fly-screen-door', currency: 'GBP', mount: 'yapis', wMm: 900, hMm: 2000 }), /unsupported_mount/);
});

test('sineklik fiyatı: montaj farkı yok', () => {
  // Fly screen door, EUR: 79 + 0.9 × 2.0 × 75 + 0 = 214
  const u = unitPrice({ series: 'pleated-fly-screen-door', currency: 'EUR', wMm: 900, hMm: 2000 });
  assert.equal(u.unit, 214);
});

// ---------- onaylı fiyat listesi: kabul örnekleri ----------

test('onaylı liste: Day & Night 4 örnek ölçü, üç para birimi', () => {
  // taban + en × boy × m²   (GBP 39/65, EUR 45/75, USD 49/85)
  const expected = {
    GBP: { '45x100': 68.25, '60x120': 85.80, '90x150': 126.75, '120x120': 132.60 },
    EUR: { '45x100': 78.75, '60x120': 99.00, '90x150': 146.25, '120x120': 153.00 },
    USD: { '45x100': 87.25, '60x120': 110.20, '90x150': 163.75, '120x120': 171.40 },
  };
  for (const [cur, rows] of Object.entries(expected)) {
    for (const [size, price] of Object.entries(rows)) {
      const [w, h] = size.split('x').map(Number);
      const u = unitPrice({ series: 'day-night-pleated-blind', currency: cur, wMm: w * 10, hMm: h * 10 });
      assert.equal(u.unit, price, `${cur} ${size}`);
    }
  }
});

test('üretim payı yok: müşterinin ölçüsü üretime ve fiyata aynen gider', () => {
  const uk = cartLine({ market: 'UK', series: 'day-night-pleated-blind', width: '45,5', height: '100,3', qty: 1 });
  assert.deepEqual(uk.production, { widthMm: 455, heightMm: 1003 });
  const nl = cartLine({ market: 'NL', series: 'day-night-pleated-blind', width: '455', height: '1003', qty: 1 });
  assert.deepEqual(nl.production, uk.production);
  // Aynı ölçü → aynı fiyat hesabı (para birimi farklı, alan aynı)
  assert.equal(uk.areaM2, nl.areaM2);
  // 39 + 0.455 × 1.003 × 65 = 68.66
  assert.equal(uk.unit, 68.66);
});
