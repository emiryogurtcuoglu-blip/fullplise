# Codex devir notu: Fullplise yorum modülünün Comwize'a kurulumu

## Amaç
fullplise.com'daki Elfsight Google yorumları bloğunun yerine, hazır olan `yorum-modulu/modul.html` kodunu koymak. Tasarım ve içerik site sahibince onaylandı; yeniden tasarlama, kodu yeniden yazma.

Kod: `https://github.com/emiryogurtcuoglu-blip/fullplise`, dal `claude/nifty-gauss-op3vkf`, klasör `yorum-modulu/`.

## Durum
- Canlı siteye henüz hiçbir şey eklenmedi. Elfsight çalışıyor.
- Modül tek parça HTML+CSS+JS; ağ isteği, kütüphane, API anahtarı yok. Yorumlar kodun içinde, ayda bir elle güncellenecek. Google API / Make kurma, istenmiyor.
- Modül Shadow DOM kullanır, tema CSS'iyle karışmaz. Dili `<html lang>` değerinden alır (tr, en, de, nl).
- Test sayfasında testler geçti (`node yorum-modulu/test/modul.test.js`, Playwright gerekir). Canlı temada **henüz denenmedi**.

## Elfsight nerede
Blok: "Google Puan", kimliği `google_puan_1748617110`. 29.12.2026 taramasında 5 sayfada bulundu:
`/tr`, `/en`, `/de`, `/nl`, `/tr/kategori/plise-perde`
Kodun yedeği: `yorum-modulu/yedek/elfsight-blok-2026-12-29.html`

## Kesin kurallar
- Elfsight bloğunu SİLME, yalnızca pasife al. Aboneliği iptal etme; onu site sahibi yapacak.
- Fiyat, ölçü hesaplama, sepet/ödeme, Analytics, Meta Pixel, SEO ve yapılandırılmış veri, para birimi, dil/yönlendirme, tema ve diğer bloklara dokunma.
- Comwize'a girişi site sahibi yapar. Şifre isteme, kaydetme, dosyaya yazma.
- Yorum, puan, isim uydurma veya metin düzeltme. Yazım hataları bilinçli olarak korunuyor.
- Değişikliği canlıya kaydetmeden hemen önce dur, ne yapacağını göster ve site sahibinden açık onay al.

## Adımlar
1. (İsteğe bağlı, yayından ÖNCE) Hız karşılaştırması: `npm i playwright && npx playwright install chromium`, sonra `node yorum-modulu/test/olcum.js`. Canlı siteye yazmaz; yeni modülü yalnızca kendi tarayıcısında değiştirip 3'er ölçüm alır. Bu betik baştan sona henüz hiç çalıştırılmadı, gerekirse düzelt. "GEÇERSİZ ÖLÇÜM" derse sonucu kullanma.
2. Comwize'da "Google Puan" bloğunu bul. Paneldeki mevcut kodu yedekle karşılaştır; farklıysa güncel halini ayrıca kaydet.
3. Bloğun dillerde ve kategori sayfasında ortak mı, ayrı ayrı mı olduğunu tespit et.
4. Panelde taslak/önizleme varsa önce orada dene.
5. Onay al. Aynı konuma yeni bir HTML/kod bloğu ekle, `modul.html` içeriğinin TAMAMINI yapıştır (editör `<script>` veya `<style>` siliyorsa kaynak kod modunu kullan). Eski bloğu pasife al. İkisi aynı anda görünmesin.
6. Önbelleği temizle ve kontrol et.

## Kontrol listesi (5 sayfa, mobil 390 px ve masaüstü 1440 px)
- [ ] Başlık sayfa diline uygun; 4,8 puan ve 100 değerlendirme görünüyor
- [ ] Mobilde 1 kart + sıradakinin ucu + noktalar, parmakla kayıyor; masaüstünde 3 kart + oklar
- [ ] Filtreler ve "Devamını oku" çalışıyor (Kumaş filtresi eşleşen yorum olmadığı için gizli, normal)
- [ ] "Tüm yorumları gör" Fullplise'ın Google sayfasını açıyor
- [ ] Kaynakta ve ağ isteklerinde `elfsight` yok; konsolda yeni hata yok; yatay taşma yok
- [ ] Sepete ekleme, ölçü/fiyat hesaplama, dil değiştirme eskisi gibi

## Sorun olursa
Yeni bloğu pasife al, "Google Puan" bloğunu tekrar aktifleştir, önbelleği temizle.

## Bilinen eksikler (yayını engellemez)
- `YORUM_BIRAK` boş, bu yüzden "Yorum bırak" düğmesi gizli. Google İşletme Profili > "Yorum iste" bağlantısı gelince doldurulacak.
- İbrahim Y. yorumu "…" ile bitiyor; tam metin Google'dan alınıp tamamlanmalı.
- "Asım" adının soyadı bilinmiyor.
