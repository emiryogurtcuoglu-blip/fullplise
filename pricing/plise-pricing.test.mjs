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

test('inç: 24⅛ → 612.8 → 613 mm', () => {
  const r = parseDimension('24⅛', 'inch');
  assert.equal(r.ok, true);
  assert.equal(r.mm, 613);
  assert.equal(r.original, '24⅛');
});

test('inç: 24 1/8 ve 48 aynı sonucu verir', () => {
  assert.equal(parseDimension('24 1/8', 'inch').mm, 613);
  assert.equal(parseDimension('48', 'inch').mm, 1219);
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
  // Day & Night, GBP (TEST): 45 + 1.0 × 1.0 × 70 + 0 = 115
  const u = unitPrice({ series: 'day-night-pleated-blind', currency: 'GBP', mount: 'tavan', wMm: 1000, hMm: 1000 });
  assert.equal(u.unit, 115);
  assert.equal(u.areaM2, 1);
});

test('yapıştırmalı montaj farkı uygulanır', () => {
  const base = unitPrice({ series: 'day-night-pleated-blind', currency: 'EUR', mount: 'duvar', wMm: 600, hMm: 1200 });
  const yap = unitPrice({ series: 'day-night-pleated-blind', currency: 'EUR', mount: 'yapis', wMm: 600, hMm: 1200 });
  assert.equal(base.unit - yap.unit, 6);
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
        market: cfg.market, series: 'day-night-pleated-blind', mount: 'duvar',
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
  assert.equal(line.production.widthMm, 613);
  assert.equal(line.production.heightMm, 1219);
  assert.deepEqual(line.original, { width: '24⅛', height: '48', unit: 'inch' });
  // Honeycomb Blackout Shade USD (TEST): 60 + (0.613 × 1.219) m² × 90 + 0 (yapıştırmalı)
  const expected = 60 + (0.613 * 1.219) * 90;
  assert.equal(line.unit, Math.round(expected * 100) / 100);
});

// ---------- adet ve birden fazla satır ----------

test('adet değişince satır toplamı güncellenir, birim fiyat sabit kalır', () => {
  const a = lineTotal({ series: 'day-night-pleated-blind', currency: 'USD', mount: 'tavan', wMm: 900, hMm: 1500, qty: 1 });
  const b = lineTotal({ series: 'day-night-pleated-blind', currency: 'USD', mount: 'tavan', wMm: 900, hMm: 1500, qty: 3 });
  assert.equal(a.unit, b.unit);
  assert.equal(b.total, Math.round(a.unit * 3 * 100) / 100);
});

test('farklı ölçüler ayrı satırlar olarak kalır', () => {
  const l1 = cartLine({ market: 'UK', series: 'day-night-pleated-blind', mount: 'tavan', width: '45', height: '100', qty: 1 });
  const l2 = cartLine({ market: 'UK', series: 'day-night-pleated-blind', mount: 'tavan', width: '90', height: '150', qty: 1 });
  assert.notEqual(l1.unit, l2.unit);
  assert.notEqual(l1.production.widthMm, l2.production.widthMm);
});

// ---------- geçersiz senaryolar ----------

test('geçersiz adet (0, kesir, negatif) reddedilir', () => {
  for (const qty of [0, -1, 1.5, NaN]) {
    assert.throws(() => lineTotal({ series: 'day-night-pleated-blind', currency: 'GBP', mount: 'tavan', wMm: 800, hMm: 800, qty }), /invalid_qty/);
  }
});

test('sınır dışı ölçü fiyat üretmez', () => {
  assert.throws(() => cartLine({ market: 'UK', series: 'honeycomb-blackout-shade', mount: 'yapis', width: '250', height: '100', qty: 1 }), /width_range/);
});

test('geçersiz inç girdisi cartLine\'da hata verir', () => {
  assert.throws(() => cartLine({ market: 'US', series: 'day-night-pleated-blind', mount: 'tavan', width: '24 1/16', height: '48', qty: 1 }), /width_step/);
});

test('bilinmeyen pazar, seri veya montaj reddedilir', () => {
  assert.throws(() => cartLine({ market: 'FR', series: 'day-night-pleated-blind', mount: 'tavan', width: '1', height: '1', qty: 1 }), /unknown_market/);
  assert.throws(() => unitPrice({ series: 'x', currency: 'GBP', mount: 'tavan', wMm: 800, hMm: 800 }), /unknown_series/);
  assert.throws(() => unitPrice({ series: 'day-night-pleated-blind', currency: 'GBP', mount: 'yok', wMm: 800, hMm: 800 }), /unknown_mount/);
});

// ---------- Almanya ve kapı ürünleri ----------

test('DE pazarı: Breite × Höhe, cm, EUR', () => {
  const line = cartLine({ market: 'DE', series: 'day-night-pleated-blind', mount: 'tavan', width: '60', height: '120', qty: 1 });
  assert.equal(line.currency, 'EUR');
  assert.deepEqual(line.production, { widthMm: 600, heightMm: 1200 });
  assert.deepEqual(line.original, { width: '60', height: '120', unit: 'cm' });
});

test('kapı ürünleri pencere ölçülerini reddeder, kapı ölçüsünü kabul eder', () => {
  assert.throws(() => cartLine({ market: 'UK', series: 'pleated-fly-screen-door', mount: 'duvar', width: '45', height: '100', qty: 1 }), /width_range/);
  const ok = cartLine({ market: 'UK', series: 'honeycomb-accordion-door', mount: 'duvar', width: '90', height: '210', qty: 1 });
  // 90 + 0.9 × 2.1 × 60 + 15 = 218.40
  assert.equal(ok.unit, 218.4);
});

test('ürünün desteklemediği montaj tipi reddedilir', () => {
  // Delmesiz Honeycomb yalnızca yapıştırmalı; kapılar yalnızca duvar
  assert.throws(() => unitPrice({ series: 'honeycomb-blackout-shade', currency: 'GBP', mount: 'tavan', wMm: 800, hMm: 800 }), /unsupported_mount/);
  assert.throws(() => unitPrice({ series: 'pleated-fly-screen-door', currency: 'GBP', mount: 'tavan', wMm: 900, hMm: 2000 }), /unsupported_mount/);
});

test('montaj farkı ürüne göre fiyata eklenir', () => {
  // Fly screen door, EUR: 70 + 0.9 × 2.0 × 45 + 12 = 163
  const u = unitPrice({ series: 'pleated-fly-screen-door', currency: 'EUR', mount: 'duvar', wMm: 900, hMm: 2000 });
  assert.equal(u.unit, 163);
});
