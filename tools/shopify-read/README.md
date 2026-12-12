# Shopify salt-okunur bağlantı (Fullplise Comfort, xcxca1-75)

Windows bilgisayarınızda çalışır. Gizli bilgiler Windows Credential Manager'da saklanır.

## Bir kez kurulum

PowerShell'i açın, bu klasöre gidin ve:

```powershell
pip install keyring
python shopify_read.py setup
```

- Önce istemci kimliğini yapıştırın.
- Sonra gizli anahtarı yapıştırın (yazarken ekranda hiçbir şey görünmez; bu normal).

## Bağlantıyı test et

```powershell
python shopify_read.py test
```

Mağaza adı, para birimi, plan, ürün sayısı, ilk ürünler, varyantlar, fiyatlar, pazarlar ve dilleri yazdırır.

## Pazar ve dil kurulumu

Önce uygulamaya yazma izinlerini ekleyin: `write_markets`, `write_locales`
(ve diğer pencerenin işi için `write_products`, `write_files`).

1. `PAZAR_PLAN.bat`: Yalnızca okur. Uygulamanın gerçek izinlerini, eksik izinleri
   ve yapılacak değişiklikleri gösterir. Hiçbir şey değiştirmez.
2. `PAZAR_KUR.bat`: Aynı planı gösterir, her değişiklik için `e/h` sorar.
   Yalnızca `e` yazdıklarınız uygulanır.

Planlanan işlemler:
- Pazarlar taslak (pasif) oluşturulur: United Kingdom (GBP), Netherlands (EUR),
  Germany (EUR), United States (USD). Zaten varsa atlanır.
- Diller yayınlanmadan eklenir: en, nl, de. Zaten varsa atlanır.

Bu araç dokunmaz: ürün başlığı, açıklama, SEO, görsel/dosya, ürün durumu,
yayınlama, fiyatlar. Yalnızca `marketCreate` ve `shopLocaleEnable` işlemlerini
yapabilir; başka işlem kod seviyesinde reddedilir.

## Kayıtlı bilgileri sil

```powershell
python shopify_read.py forget
```

## Güvenlik

- Yalnızca okuma. Mutation ve subscription içeren sorgular kod seviyesinde engellenir.
- Token POST gövdesinde `client_id` ve `client_secret` ile alınır; GraphQL isteklerinde `X-Shopify-Access-Token` başlığı kullanılır.
- Token süresi dolmadan kendiliğinden yenilenir.
- Gizli bilgiler dosyaya, log'a veya çıktıya yazılmaz.

## Testler (geliştirici)

```bash
python -m unittest -v test_shopify_read
```
