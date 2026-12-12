#!/usr/bin/env python3
"""Fullplise Comfort (xcxca1-75) için salt-okunur Shopify Admin API aracı.

Kullanım (Windows PowerShell / cmd):
  python shopify_read.py setup    # istemci kimliği ve gizli anahtarı gizli olarak ister,
                                  # Windows Credential Manager'a kaydeder
  python shopify_read.py test     # token alır, mağaza/ürün/varyant/fiyat/pazar/dil bilgisini okur
  python shopify_read.py forget   # kayıtlı kimlik bilgilerini siler

Kurallar:
- Gizli bilgiler dosyaya, log'a ya da çıktıya yazılmaz.
- Token POST gövdesinde client_id/client_secret ile alınır; GraphQL'de
  X-Shopify-Access-Token başlığı kullanılır (Authorization: Bearer değil).
- Token süresi dolmadan otomatik yenilenir.
- Yalnızca okuma: mutation/subscription içeren sorgular reddedilir.
"""
import json
import re
import sys
import time
import getpass
import urllib.error
import urllib.parse
import urllib.request

SHOP = "xcxca1-75.myshopify.com"
API_VERSION = "2026-10"
SERVICE = f"shopify-{SHOP}"
TOKEN_URL = f"https://{SHOP}/admin/oauth/access_token"
GRAPHQL_URL = f"https://{SHOP}/admin/api/{API_VERSION}/graphql.json"
REFRESH_MARGIN_SECONDS = 300  # token bitmeden 5 dakika önce yenile
REQUIRED_SCOPES = ["read_products", "read_markets", "read_locales", "read_publications"]

FORBIDDEN = re.compile(r"\b(mutation|subscription)\b", re.IGNORECASE)


class ShopifyError(Exception):
    """Gizli bilgi içermeyen, kullanıcıya gösterilebilir hata."""


def http_post(url, headers, body):
    """HTTP POST. (status, text) döner. Hata gövdesi de döner ama çağıran yazdırmaz."""
    req = urllib.request.Request(url, data=body, headers=headers, method="POST")
    try:
        with urllib.request.urlopen(req, timeout=30) as resp:
            return resp.status, resp.read().decode("utf-8", "replace")
    except urllib.error.HTTPError as e:
        return e.code, e.read().decode("utf-8", "replace")


class TokenManager:
    def __init__(self, client_id, client_secret, transport=http_post):
        self._client_id = client_id
        self._client_secret = client_secret
        self._transport = transport
        self._token = None
        self._expires_at = 0.0

    def get(self, now=None):
        now = time.time() if now is None else now
        if self._token and now < self._expires_at - REFRESH_MARGIN_SECONDS:
            return self._token

        # Client Credentials Grant: kimlik bilgileri form gövdesinde gönderilir.
        body = urllib.parse.urlencode({
            "grant_type": "client_credentials",
            "client_id": self._client_id,
            "client_secret": self._client_secret,
        }).encode("utf-8")
        status, text = self._transport(
            TOKEN_URL,
            {"Content-Type": "application/x-www-form-urlencoded"},
            body,
        )
        if status != 200:
            # Yanıt gövdesini yazdırmıyoruz; hata metninde gizli bilgi olabilir.
            raise ShopifyError(
                f"Token alınamadı (HTTP {status}). Kimlik kimliği/gizli anahtarı, "
                "uygulamanın mağazaya kurulu olduğunu ve API izinlerini kontrol edin."
            )
        data = json.loads(text)
        self._token = data["access_token"]
        self._expires_at = now + int(data.get("expires_in", 86400))
        return self._token


def graphql(token_manager, query, variables=None, transport=http_post, now=None):
    if FORBIDDEN.search(query):
        raise ShopifyError("Yazma/abonelik içeren sorgu engellendi. Bu araç yalnızca okuma yapar.")
    token = token_manager.get(now)
    payload = json.dumps({"query": query, "variables": variables or {}}).encode("utf-8")
    status, text = transport(
        GRAPHQL_URL,
        {"Content-Type": "application/json", "X-Shopify-Access-Token": token},
        payload,
    )
    if status != 200:
        raise ShopifyError(f"GraphQL isteği başarısız (HTTP {status}).")
    data = json.loads(text)
    if data.get("errors"):
        messages = "; ".join(e.get("message", "?") for e in data["errors"])
        raise ShopifyError(f"GraphQL hatası: {messages}")
    return data["data"]


READ_QUERY = """
query Overview {
  shop {
    name myshopifyDomain currencyCode plan { displayName }
    enabledPresentmentCurrencies
    billingAddress { countryCodeV2 }
  }
  productsCount { count }
  products(first: 10) {
    nodes {
      title
      status
      variants(first: 5) {
        nodes { title sku price selectedOptions { name value } }
      }
    }
  }
  markets(first: 20) { nodes { name enabled } }
  shopLocales { locale primary published }
}
"""


def format_report(data):
    shop = data["shop"]
    lines = [
        f"Mağaza: {shop['name']} ({shop['myshopifyDomain']})",
        f"Para birimi: {shop['currencyCode']}",
        f"Plan: {(shop.get('plan') or {}).get('displayName', '?')}",
        f"Fatura ülkesi: {(shop.get('billingAddress') or {}).get('countryCodeV2', '?')}",
        f"Satışa açık para birimleri: {', '.join(shop.get('enabledPresentmentCurrencies') or []) or '?'}",
        f"Ürün sayısı: {data['productsCount']['count']}",
        "",
        "İlk ürünler ve varyantlar:",
    ]
    for p in data["products"]["nodes"]:
        lines.append(f"  - {p['title']} [{p['status']}]")
        for v in p["variants"]["nodes"]:
            opts = ", ".join(f"{o['name']}={o['value']}" for o in v["selectedOptions"])
            lines.append(f"      · {v['title']} | SKU={v['sku'] or '-'} | fiyat={v['price']} | {opts}")
    lines.append("")
    lines.append("Pazarlar:")
    for m in data["markets"]["nodes"]:
        lines.append(f"  - {m['name']} (aktif={m['enabled']})")
    lines.append("")
    lines.append("Diller:")
    for loc in data["shopLocales"]:
        lines.append(f"  - {loc['locale']} (birincil={loc['primary']}, yayında={loc['published']})")
    return "\n".join(lines)


# --- Windows Credential Manager (keyring üzerinden) ---

def _keyring():
    try:
        import keyring  # pip install keyring
    except ImportError:
        raise SystemExit("Önce şunu çalıştırın:  pip install keyring")
    return keyring


def save_credentials():
    kr = _keyring()
    client_id = input("İstemci kimliği (Client ID): ").strip()
    client_secret = getpass.getpass("İstemci gizli anahtarı (yazarken görünmez; yapıştırıp Enter): ").strip()
    if not client_id or not client_secret:
        raise SystemExit("Boş değer girildi, kaydedilmedi.")
    kr.set_password(SERVICE, "client_id", client_id)
    kr.set_password(SERVICE, "client_secret", client_secret)
    print("Kaydedildi: Windows Credential Manager (Kimlik Bilgisi Yöneticisi).")


def load_credentials():
    kr = _keyring()
    client_id = kr.get_password(SERVICE, "client_id")
    client_secret = kr.get_password(SERVICE, "client_secret")
    if not client_id or not client_secret:
        raise SystemExit("Kayıtlı kimlik bilgisi yok. Önce:  python shopify_read.py setup")
    return client_id, client_secret


def forget_credentials():
    kr = _keyring()
    for name in ("client_id", "client_secret"):
        try:
            kr.delete_password(SERVICE, name)
        except Exception:
            pass
    print("Kayıtlı kimlik bilgileri silindi.")


def main(argv):
    if len(argv) != 2 or argv[1] not in ("setup", "test", "forget"):
        print(__doc__)
        return 2
    cmd = argv[1]
    if cmd == "setup":
        save_credentials()
        return 0
    if cmd == "forget":
        forget_credentials()
        return 0
    client_id, client_secret = load_credentials()
    tm = TokenManager(client_id, client_secret)
    try:
        data = graphql(tm, READ_QUERY)
    except ShopifyError as e:
        print(f"HATA: {e}")
        return 1
    print("Bağlantı başarılı. Okunan veriler:\n")
    print(format_report(data))
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
