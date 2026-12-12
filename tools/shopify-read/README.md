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
