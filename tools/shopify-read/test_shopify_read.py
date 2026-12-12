import json
import unittest
import urllib.parse

import shopify_read as sr

CID = "test-client-id"
CSEC = "test-client-secret-value"


class FakeTransport:
    """Sahte HTTP. Gelen istekleri kaydeder; token ve GraphQL yanıtı verir."""

    def __init__(self, token="tok-1", expires_in=86400, token_status=200, gql_status=200, gql_body=None):
        self.calls = []
        self.token = token
        self.expires_in = expires_in
        self.token_status = token_status
        self.gql_status = gql_status
        self.gql_body = gql_body

    def __call__(self, url, headers, body):
        self.calls.append((url, dict(headers), body))
        if url == sr.TOKEN_URL:
            if self.token_status != 200:
                return self.token_status, "<html>400 invalid_request</html>"
            return 200, json.dumps({"access_token": self.token, "expires_in": self.expires_in})
        if self.gql_status != 200:
            return self.gql_status, "err"
        return 200, json.dumps(self.gql_body or {"data": {"ok": True}})


class TokenTests(unittest.TestCase):
    def test_token_request_puts_credentials_in_body_not_headers(self):
        t = FakeTransport()
        tm = sr.TokenManager(CID, CSEC, transport=t)
        tm.get(now=1000)
        url, headers, body = t.calls[0]
        self.assertEqual(url, sr.TOKEN_URL)
        self.assertEqual(headers["Content-Type"], "application/x-www-form-urlencoded")
        self.assertNotIn("Authorization", headers)
        form = urllib.parse.parse_qs(body.decode())
        self.assertEqual(form["grant_type"], ["client_credentials"])
        self.assertEqual(form["client_id"], [CID])
        self.assertEqual(form["client_secret"], [CSEC])

    def test_token_is_reused_until_near_expiry_then_refreshed(self):
        t = FakeTransport(expires_in=3600)
        tm = sr.TokenManager(CID, CSEC, transport=t)
        tm.get(now=1000)
        tm.get(now=2000)  # hâlâ geçerli
        self.assertEqual(len(t.calls), 1)
        t.token = "tok-2"
        tm.get(now=1000 + 3600 - 100)  # yenileme eşiğinin içinde
        self.assertEqual(len(t.calls), 2)

    def test_token_error_does_not_leak_secret(self):
        t = FakeTransport(token_status=400)
        tm = sr.TokenManager(CID, CSEC, transport=t)
        with self.assertRaises(sr.ShopifyError) as cm:
            tm.get(now=1000)
        self.assertNotIn(CSEC, str(cm.exception))
        self.assertNotIn(CID, str(cm.exception))


class GraphQLTests(unittest.TestCase):
    def test_graphql_uses_access_token_header_not_bearer(self):
        t = FakeTransport(token="abc123")
        tm = sr.TokenManager(CID, CSEC, transport=t)
        sr.graphql(tm, "query { shop { name } }", transport=t, now=1000)
        gql_call = t.calls[-1]
        self.assertEqual(gql_call[0], sr.GRAPHQL_URL)
        self.assertEqual(gql_call[1]["X-Shopify-Access-Token"], "abc123")
        self.assertNotIn("Authorization", gql_call[1])

    def test_mutation_is_blocked_before_any_request(self):
        t = FakeTransport()
        tm = sr.TokenManager(CID, CSEC, transport=t)
        with self.assertRaises(sr.ShopifyError):
            sr.graphql(tm, "mutation { productUpdate(input:{id:\"x\"}) { product { id } } }", transport=t, now=1000)
        self.assertEqual(t.calls, [])  # ne token ne GraphQL isteği yapıldı

    def test_subscription_is_blocked(self):
        t = FakeTransport()
        tm = sr.TokenManager(CID, CSEC, transport=t)
        with self.assertRaises(sr.ShopifyError):
            sr.graphql(tm, "subscription { x }", transport=t, now=1000)

    def test_graphql_errors_are_reported(self):
        t = FakeTransport(gql_body={"errors": [{"message": "Access denied for products"}]})
        tm = sr.TokenManager(CID, CSEC, transport=t)
        with self.assertRaises(sr.ShopifyError) as cm:
            sr.graphql(tm, "query { x }", transport=t, now=1000)
        self.assertIn("Access denied", str(cm.exception))

    def test_read_query_is_read_only(self):
        self.assertIsNone(sr.FORBIDDEN.search(sr.READ_QUERY))
        self.assertTrue(sr.READ_QUERY.lstrip().startswith("query"))


class ReportTests(unittest.TestCase):
    def test_report_contains_shop_products_prices_and_variants(self):
        data = {
            "shop": {"name": "Fullplise Comfort", "myshopifyDomain": sr.SHOP, "currencyCode": "GBP",
                     "plan": {"displayName": "Basic"},
                     "enabledPresentmentCurrencies": ["USD", "GBP"],
                     "billingAddress": {"countryCodeV2": "TR"}},
            "productsCount": {"count": 1},
            "products": {"nodes": [{"title": "Mercury", "status": "ACTIVE", "variants": {"nodes": [
                {"title": "45 x 100", "sku": "M-45", "price": "99.00",
                 "selectedOptions": [{"name": "Size", "value": "45x100"}]}]}}]},
            "markets": {"nodes": [{"name": "United Kingdom", "enabled": True}]},
            "shopLocales": [{"locale": "en", "primary": True, "published": True}],
        }
        out = sr.format_report(data)
        self.assertIn("Fullplise Comfort", out)
        self.assertIn("fiyat=99.00", out)
        self.assertIn("Size=45x100", out)
        self.assertIn("United Kingdom", out)
        self.assertIn("USD, GBP", out)
        self.assertIn("Fatura ülkesi: TR", out)


if __name__ == "__main__":
    unittest.main()
