# Fullplise Google yorum modülü

Durum: tasarım onaylı, testler geçiyor, **canlıya alınmadı**.

| Dosya | İşi |
|---|---|
| `modul.html` | Comwize bloğuna yapıştırılacak kod (HTML+CSS+JS) |
| `onizleme/` | Tasarım önizlemesi (örnek kart içerir, **canlıda kullanılmaz**) |
| `yedek/` | Canlı Elfsight bloğunun yedeği (29.12.2026) |
| `test/` | `modul.test.js`, `olcum.js` (canlı sayfada A/B hız ölçümü) |

Elfsight şu sayfalarda: `/tr`, `/en`, `/de`, `/nl`, `/tr/kategori/plise-perde` (blok: `google_puan_1748617110`).

## Ayda bir güncelleme (elle)
Comwize'da yorum bloğunu açın, "AYDA BİR GÜNCELLENEN BÖLÜM" içinde:
1. `PUAN` ve `SAYI` değerlerini Google'daki güncel değerlerle değiştirin (puanda nokta: 4.8).
2. Yeni yorumu listenin en üstüne aynı biçimde ekleyin: ['Ad S.','2026-12',5,`Yorum metni`],
3. Metni Google'daki gibi, değiştirmeden yazın. İlk 8 yorum görünür; eskiler silinebilir.

## Yayından önce
- 7-8 gerçek yorum (ad, ay, yıldız, metin), güncel puan ve sayı, "Yorum iste" bağlantısı.
- Site sahibinin açık onayı.

## Yayın
Elfsight kodu silinmez: Comwize'da mevcut blok pasife alınır, yeni kod ayrı blok olarak aynı yere eklenir. 5 sayfa mobil ve masaüstünde kontrol edilir.

## Geri dönüş
Yeni bloğu pasife al, Elfsight bloğunu aktifleştir. Blok silinmişse `yedek/` içindeki kodu yapıştır. Elfsight aboneliği, yeni modül sorunsuz çalıştığı doğrulanana kadar iptal edilmez.
