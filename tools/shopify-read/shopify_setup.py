#!/usr/bin/env python3
"""Fullplise Comfort: pazar ve dil kurulumu. Her değişiklik onayla uygulanır.

Kullanım:
  python shopify_setup.py plan   # yalnızca okur; izinleri ve yapılacak değişiklikleri gösterir
  python shopify_setup.py kur    # planı gösterir, her değişiklik için e/h sorar, onaylananı uygular

Bu araç DOKUNMAZ: ürün başlığı, açıklama, SEO, görsel/dosya, ürün durumu ve
yayınlama, fiyatlar. Yalnızca aşağıdaki MUTATIONS listesindeki işlemleri yapabilir.
Pazarlar taslak/pasif oluşturulur; diller yayınlanmadan eklenir.
"""
import json
import re
import sys

import shopify_read as sr

TARGET_MARKETS = [
    {"name": "United Kingdom", "country": "GB", "currency": "GBP"},
    {"name": "Netherlands", "country": "NL", "currency": "EUR"},
    {"name": "Germany", "country": "DE", "currency": "EUR"},
    {"name": "United States", "country": "US", "currency": "USD"},
]
TARGET_LOCALES = ["en", "nl", "de"]

EXPECTED_SCOPES = [
    "read_products", "read_markets", "read_locales", "read_publications",
    "write_markets", "write_locales", "write_products", "write_files",
]

# İzin verilen yazma işlemleri: sabit metin, başka mutation çalıştırılamaz.
MUTATIONS = {
    "marketCreate": (
        "mutation MarketCreate($input: MarketCreateInput!) { "
        "marketCreate(input: $input) { market { id name } userErrors { field message } } }"
    ),
    "shopLocaleEnable": (
        "mutation LocaleEnable($locale: String!) { "
        "shopLocaleEnable(locale: $locale) { shopLocale { locale } "
        "userErrors { field message } } }"
    ),
}
REQUIRED_SCOPE = {"marketCreate": "write_markets", "shopLocaleEnable": "write_locales"}

# Güvenlik ağı: izinli mutation metinleri bu konulara asla değinmemeli.
OFF_LIMITS = re.compile(r"product|publish|file|seo|price|variant|status", re.IGNORECASE)
for _name, _text in MUTATIONS.items():
    assert not OFF_LIMITS.search(_text), f"yasaklı alan içeren mutation: {_name}"

STATE_QUERY = """
query SetupState {
  shop { currencyCode enabledPresentmentCurrencies }
  currentAppInstallation { accessScopes { handle } }
  markets(first: 50) { nodes { name } }
  shopLocales { locale published }
  marketInput: __type(name: "MarketCreateInput") { inputFields { name } }
  marketStatus: __type(name: "MarketStatus") { enumValues { name } }
}
"""


def build_plan(state):
    """Okunan durumdan değişiklik listesi ve notlar üretir. Hiçbir şey yazmaz."""
    fields = {f["name"] for f in ((state.get("marketInput") or {}).get("inputFields") or [])}
    statuses = {v["name"] for v in ((state.get("marketStatus") or {}).get("enumValues") or [])}
    existing_markets = {m["name"].strip().lower() for m in state["markets"]["nodes"]}
    existing_locales = {loc["locale"] for loc in state["shopLocales"]}
    enabled_currencies = set(state["shop"].get("enabledPresentmentCurrencies") or [])
    scopes = {s["handle"] for s in state["currentAppInstallation"]["accessScopes"]}

    changes, notes = [], []

    for m in TARGET_MARKETS:
        if m["name"].lower() in existing_markets:
            notes.append(f"Pazar zaten var, atlanıyor: {m['name']}")
            continue
        market_input = {"name": m["name"]}
        if "status" in fields and "DRAFT" in statuses:
            market_input["status"] = "DRAFT"
        elif "enabled" in fields:
            market_input["enabled"] = False
        else:
            notes.append(f"{m['name']}: pazarı pasif oluşturma alanı bulunamadı; güvenlik için atlandı.")
            continue
        if "conditions" in fields:
            market_input["conditions"] = {"regionsCondition": {"regions": [{"countryCode": m["country"]}]}}
        elif "regions" in fields:
            market_input["regions"] = [{"countryCode": m["country"]}]
        else:
            notes.append(f"{m['name']}: ülke alanı bulunamadı; atlandı.")
            continue
        if "currencySettings" in fields:
            market_input["currencySettings"] = {"baseCurrency": m["currency"], "localCurrencies": False}
        else:
            notes.append(f"{m['name']}: para birimi bu API sürümünde pazar oluştururken verilemiyor.")
        if m["currency"] not in enabled_currencies:
            notes.append(
                f"UYARI: {m['currency']} mağazada satışa açık para birimleri arasında yok. "
                f"{m['name']} pazarında bu para birimiyle ödeme alınamayabilir."
            )
        changes.append({
            "op": "marketCreate",
            "summary": f"Pazar oluştur (taslak/pasif): {m['name']} — ülke {m['country']}, para birimi {m['currency']}",
            "variables": {"input": market_input},
        })

    for loc in TARGET_LOCALES:
        if loc in existing_locales:
            notes.append(f"Dil zaten ekli, atlanıyor: {loc}")
            continue
        changes.append({
            "op": "shopLocaleEnable",
            "summary": f"Dil ekle (yayınlanmadan): {loc}",
            "variables": {"locale": loc},
        })

    for c in changes:
        need = REQUIRED_SCOPE[c["op"]]
        c["blocked"] = None if need in scopes else f"İzin eksik: {need}"

    notes.append("Fiyat değişikliği planlanmadı: onaylı satış fiyatı yok.")
    missing = [s for s in EXPECTED_SCOPES if s not in scopes]
    return changes, notes, sorted(scopes), missing


def run_mutation(token_manager, op, variables, transport=sr.http_post):
    if op not in MUTATIONS:
        raise sr.ShopifyError(f"İzin verilmeyen işlem: {op}")
    token = token_manager.get()
    payload = json.dumps({"query": MUTATIONS[op], "variables": variables}).encode("utf-8")
    status, text = transport(
        sr.GRAPHQL_URL,
        {"Content-Type": "application/json", "X-Shopify-Access-Token": token},
        payload,
    )
    if status != 200:
        raise sr.ShopifyError(f"İstek başarısız (HTTP {status}).")
    data = json.loads(text)
    if data.get("errors"):
        raise sr.ShopifyError("GraphQL hatası: " + "; ".join(e.get("message", "?") for e in data["errors"]))
    return data["data"][op]


def print_plan(changes, notes, scopes, missing):
    print("Uygulamanın gerçek izinleri:", ", ".join(scopes) or "-")
    if missing:
        print("Eksik izinler:", ", ".join(missing))
    print()
    print(f"Planlanan değişiklikler ({len(changes)}):")
    for i, c in enumerate(changes, 1):
        flag = f"  [ENGELLİ: {c['blocked']}]" if c["blocked"] else ""
        print(f"  {i}. {c['summary']}{flag}")
        print("     " + json.dumps(c["variables"], ensure_ascii=False))
    print()
    print("Notlar:")
    for n in notes:
        print("  - " + n)


def apply(token_manager, changes, ask=input, transport=sr.http_post):
    applied = 0
    for i, c in enumerate(changes, 1):
        print(f"\n[{i}/{len(changes)}] {c['summary']}")
        print("     " + json.dumps(c["variables"], ensure_ascii=False))
        if c["blocked"]:
            print(f"     Atlandı: {c['blocked']}")
            continue
        if ask("     Uygulansın mı? (e/h): ").strip().lower() != "e":
            print("     Atlandı (onay verilmedi).")
            continue
        result = run_mutation(token_manager, c["op"], c["variables"], transport)
        errors = result.get("userErrors") or []
        if errors:
            print("     Shopify reddetti: " + "; ".join(e.get("message", "?") for e in errors))
        else:
            print("     Uygulandı.")
            applied += 1
    print(f"\nToplam uygulanan: {applied}")
    return applied


def main(argv):
    if len(argv) != 2 or argv[1] not in ("plan", "kur"):
        print(__doc__)
        return 2
    client_id, client_secret = sr.load_credentials()
    tm = sr.TokenManager(client_id, client_secret)
    try:
        state = sr.graphql(tm, STATE_QUERY)
        changes, notes, scopes, missing = build_plan(state)
        print_plan(changes, notes, scopes, missing)
        if argv[1] == "kur":
            apply(tm, changes)
    except sr.ShopifyError as e:
        print(f"HATA: {e}")
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
