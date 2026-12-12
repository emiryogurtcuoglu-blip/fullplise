# Easify Custom Product Options (Pro) — teknik değerlendirme

Tarih: 2026-12-12. Kaynak: Easify Product Options belgeleri (easify.gitbook.io) ve
Shopify Functions belgeleri (shopify.dev). Mağazada henüz hiçbir şey değiştirilmedi.

## Belgeden doğrulananlar

- **Dimension seçeneği (Pro/Premium):** 1–3 ölçü (X/Y/Z), ölçü başına min/max,
  birim eki (suffix). Fiyat formülü değişkenleri: `x`, `y`, `z`, `{{price}}`,
  `{{variant_price}}`. Örnek: `x * y * {{price}}`.
- **Taban ücretin iki kez eklenmesi:** Belge: "The pricing formula calculates the
  total price ... including the main product price. To avoid doubling the main
  product price ... set the main product price to $0.00 and hide the Price section".
- **Fiyatın sepete aktarımı (varsayılan "Cart Transform" sürümü):** Ek fiyat bir
  "virtual surcharge" olarak ana ürün satırına eklenir; checkout'ta ürün ve ek
  fiyat tek grup hâlinde görünür. Easify herkese açık bir App Store uygulaması
  olduğu için Shopify Functions'ı Plus olmayan planlarda kullanabilir.
- **"Separate Items" sürümü:** Her ek fiyat gerçek bir ürün olur; ancak bu sürümde
  "Dimension & Quantity formula pricing" **desteklenmez**. Ölçü formülü için
  varsayılan Cart Transform sürümü gerekir.
- **MCP:** Easify'ın resmî bir MCP/Claude bağlantısı bulunamadı. Arama sonuçlarında
  çıkan bağlantı üçüncü taraf, ücretli bir otomasyon hizmetine (MESA) ait.

## Belgede cevabı olmayan, şartları doğrudan etkileyen konular

1. **Fiyat sunucuda mı hesaplanıyor?** Cart Transform fonksiyonu ek tutarı
   ölçülerden kendisi mi yeniden hesaplıyor, yoksa tarayıcının sepete yazdığı bir
   tutarı mı kullanıyor? İkincisiyse müşteri Cart API ile fiyatı düşürebilir.
   Belgede yok; Cart API manipülasyon testiyle doğrulanmalı.
2. **Para birimi başına bağımsız fiyat:** Formülde tek bir `{{price}}` var.
   GBP/EUR için ayrı taban ve m² bedeli girilebildiğine dair bilgi yok; büyük
   ihtimalle kur çevrimi uygulanıyor. Onaylı fiyat tablosu bağımsız fiyat istiyor.
   - `{{variant_price}}` Markets sabit fiyat listesinden pazar fiyatını alıyorsa
     kısmi çözüm olabilir, ama onaylı fiyatlarda m²/taban oranı para birimleri
     arasında sabit olmadığından tek formülle birebir sağlanamıyor.
3. **Pazara göre ölçü birimi:** Dimension seçeneğinin birimi sabit. Pazara göre
   otomatik cm/mm/inç seçimi belgede yok. Birim seçici + koşullu mantık ile
   kurulabilir ama müşteri seçmek zorunda kalır.
4. **1/8 inç hassasiyeti:** Ondalık adım (0,125) desteği belgede yok.
5. **Formülde sabit sayı:** `59 + x*y/10000*109` gibi sabit sayılı formülün
   desteklenip desteklenmediği belgede yok.

## Test için engel

- Ürünler taslak olduğu için storefront'ta sepete eklenemez. Ürün sayfası, sepet
  ve Cart API testleri için ürünün Online Store'da erişilebilir olması gerekir
  (ör. Shopify'ın "Unlisted" durumu: koleksiyon ve aramada görünmez, ama link ile
  açılır). Bu, ürünü taslaktan çıkarmak demektir; sahibin onayı gerekir.
- Easify'ın tema uygulama bloğunu/eklentisini etkinleştirmek Premium V1 temasının
  ayarlarını değiştirir; 12 Aralık güncellemelerinin üzerine yazılmamalı.

## Easify desteğine sorulacaklar (İngilizce)

1. With the default Cart Transform version, is the Dimension formula surcharge
   recalculated server-side inside your Shopify Function from the entered
   dimensions and the option-set configuration, or does the function trust an
   amount or property sent from the browser? If a customer edits cart line
   properties via /cart/add.js or /cart/change.js, can they lower the price?
2. Can we set independent prices per currency (GBP, EUR, USD) for the Dimension
   formula, without exchange-rate conversion? Does `{{variant_price}}` use the
   Shopify Markets fixed price-list price in the customer's currency?
3. Can the formula contain constants, e.g. `59 + x * y / 10000 * 109`?
4. Can the Dimension input accept decimals in 0.125 steps (1/8 inch), and can the
   unit/labels differ per market (cm for UK/DE, mm for NL, inch for US)?
5. Are the entered dimensions saved on the order as line item properties?
6. Is the Pro plan enough for all of the above?
