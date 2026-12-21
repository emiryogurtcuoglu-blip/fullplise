# Plise Perdenin Kullanım Ömrü Ne Kadardır? (taslak)

Durum: **Taslak onaylandı (21.12.2026), panele yüklenmeyi bekliyor.** Panelde önce taslak olarak kaydedilecek, "Yayınla" onayıyla yayına alınacak.

## Panel alanları

| Alan | Değer |
|---|---|
| Başlık (H1) | Plise Perdenin Kullanım Ömrü Ne Kadardır? |
| Slug | `plise-perde-kullanim-omru` → https://www.fullplise.com/tr/blog/plise-perde-kullanim-omru |
| Meta başlık (54 karakter) | Plise Perdenin Kullanım Ömrü Ne Kadardır? \| Full Plise |
| Meta açıklama (135 karakter) | Plise perde kaç yıl dayanır? Ömrü kumaş ve aksesuar kalitesine, montaja ve ip ayarına bağlıdır. Ömrü uzatmanın 5 pratik yolu bu yazıda. |
| İçerik | `yazi.html` (yaklaşık 740 kelime; içerikte H1 yok, başlık alanından gelir) |
| SSS şeması | `faq-schema-panel.html` (panel `<script>` kabul ediyorsa içeriğin sonuna eklenir), düz JSON: `faq-schema.json` |

## Anahtar kelimeler

- Ana: **plise perde kullanım ömrü** / plise perde ömrü ne kadardır
- Yan: plise perde kaç yıl dayanır, plise perde ip ayarı, plise perde ipi sıkı, plise perde güneşe dayanıklı mı, plise perde aksesuarları

## Search Console (son 90 gün) özet

- "plise perde ömrü ne kadardır" + "plise perde kaç yıl dayanır": toplam yaklaşık 45 gösterim. Bu sorgular için şu an kategori sayfası (1,5. sıra), `plise-perde-kalitesi-nasil-anlasilir-1` (8,5. sıra) ve `plise-perde-kullanisli-mi` (3. sıra) gösteriliyor. Bu konuya ayrılmış bir yazı yok.
- "plise perde güneşe dayanıklı mı": 48 gösterim, `plise-perde-kalitesi-nasil-anlasilir-1` 2,9. sırada.
- İp konusu sitenin en güçlü alanı: `plise-perde-ip-ayari-nasil-yapilir` ve `plise-perde-ipi-nasil-takilir` 3. sıra civarında, binlerce gösterim alıyor. Bu yüzden yazı ip ayarını anlatmak yerine o yazıya link veriyor.
- Yamyamlaşmayı önlemek için yazıda "kaliteli plise perde nasıl anlaşılır" başlığı kullanılmadı. Kalite yazısından bu yazıya bir link eklemek iyi olur.

## İç linkler

1. `/tr/blog/plise-perde-ip-ayari-nasil-yapilir` (eski blog yazısı)
2. `/tr/plise-perde-olcu-ve-montaj`
3. `/tr/kategori/plise-perde-aksesuarlari`
4. `/tr/kategori/numune-kumas`
5. WhatsApp: `https://wa.me/902167845606`

Yayından sonra tüm linkler canlı sayfada kontrol edilecek.

## Görseller (AI ile üretildi, ürün fotoğrafı değil, atmosfer görseli)

| Dosya adı | Nerede | Alt metin | Canva |
|---|---|---|---|
| `plise-perde-kullanim-omru-1.webp` (1200x630) | Kapak | Oturma odası penceresinde yarıya kadar indirilmiş krem rengi plise perde | https://www.canva.com/M/MAHeVyHCTtE |
| `plise-perde-kullanim-omru-2.webp` | İp başlığının altı | Plise perde kumaşının pileleri ve ipin geçtiği yan profil detayı | https://www.canva.com/M/MAHeV15qezk |

Not: Bu bulut oturumu Canva'dan tam boy dosya indiremedi. WebP'ye çevirme (≤200 KB) ve isimlendirme yükleme adımında yapılacak. Elinde gerçek montaj fotoğrafı varsa yazı içi görselin yerine o kullanılmalı.

## Onayda kesinleşenler

Emirhan taslağı olduğu gibi onayladı. Bu yüzden:
- "Kapalı durması" ifadesi **yukarı toplanmış** hâl olarak kaldı.
- Yazıda yıl sayısı verilmedi.
- Kuş gözü, ipin kumaşta geçtiği delikler olarak anlatıldı.

## Panele yükleme adımları

1. Görselleri Canva linklerinden indir (yukarıdaki tablo). Mümkünse WebP'ye çevir (en fazla 200 KB), tabloda yazan dosya adlarını ver.
2. Panelde Blog > Yeni yazı ekranını aç.
3. Başlık, slug, meta başlık ve meta açıklamayı yukarıdaki tablodan gir.
4. Editörü HTML/kaynak kod moduna al ve `yazi.html` içeriğini yapıştır (en baştaki `<!-- ... -->` satırı hariç).
5. Yazı içi görseli `plise-perde-kullanim-omru-2.webp` adıyla yükle. Editör görsel yolunu değiştirirse `<img src="...">` kısmını panelin verdiği adresle güncelle. Alt metni tablodan gir.
6. Kapak görselini yükle ve alt metnini gir.
7. Panel `<script>` kabul ediyorsa `faq-schema-panel.html` içeriğini yazının sonuna ekle.
8. **Taslak olarak kaydet.** Önizlemeye masaüstünde ve mobilde bak, sonra "Yayınla" onayıyla yayına al.
9. Yayından sonra canlı sayfada linkleri ve görselleri kontrol et. Search Console'da URL denetimi yapıp dizine eklenme isteği gönder.
