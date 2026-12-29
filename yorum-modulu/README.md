# Fullplise Google yorum modülü

Durum: tasarım onaylı, testler geçiyor, **canlıya alınmadı**.

| Dosya | İşi |
|---|---|
| `modul.html` | Comwize bloğuna yapıştırılacak kod (HTML+CSS+JS) |
| `guncelle.mjs` | Günde 1 kez Google Business Profile → `yorumlar.json` |
| `onizleme/` | Tasarım önizlemesi. `yorumlar.json` örnek kart içerir, **canlıda kullanılmaz** |
| `yedek/` | Canlı Elfsight bloğunun yedeği (29.12.2026) |
| `test/` | `modul.test.js`, `guncelle.test.js`, `olcum.js` (canlı sayfada A/B hız ölçümü) |

Elfsight şu sayfalarda: `/tr`, `/en`, `/de`, `/nl`, `/tr/kategori/plise-perde` (blok: `google_puan_1748617110`).

## Yayından önce
1. Google Business Profile API erişimi (OAuth istemcisi, refresh token, konum kimliği). Anahtarlar yalnızca zamanlanmış görevin gizli ayarlarında durur.
2. `yorumlar.json` için adres: tercihen fullplise.com altı. Başka alan adıysa CORS izni gerekir. Dosyayı git geçmişinde biriktirmeyin (Google: en fazla 30 gün saklama).
3. `modul.html` içinde `__FEED__` (JSON adresi) ve `__PLACE__` (Google Place ID) doldurulur. Place ID boşsa "Yorum bırak" düğmesi gizlenir.
4. `node test/olcum.js` ile önce/sonra ölçümü.
5. Site sahibinin açık onayı.

## Yayın
Elfsight kodu silinmez: Comwize'da mevcut blok pasife alınır, yeni kod ayrı blok olarak aynı yere eklenir. 5 sayfa mobil ve masaüstünde kontrol edilir.

## Geri dönüş
Yeni bloğu pasife al, Elfsight bloğunu aktifleştir. Blok silinmişse `yedek/` içindeki kodu yapıştır. Elfsight aboneliği, yeni modül sorunsuz çalıştığı doğrulanana kadar iptal edilmez.
