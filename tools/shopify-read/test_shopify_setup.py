import json
import unittest

import shopify_read as sr
import shopify_setup as ss

ALL_SCOPES = ss.EXPECTED_SCOPES


def make_state(scopes=ALL_SCOPES, markets=("Türkiye",), locales=("tr",),
               fields=("name", "status", "conditions", "currencySettings"),
               statuses=("ACTIVE", "DRAFT"), currencies=("USD",)):
    return {
        "shop": {"currencyCode": "USD", "enabledPresentmentCurrencies": list(currencies)},
        "currentAppInstallation": {"accessScopes": [{"handle": s} for s in scopes]},
        "markets": {"nodes": [{"name": n} for n in markets]},
        "shopLocales": [{"locale": l, "published": True} for l in locales],
        "marketInput": {"inputFields": [{"name": f} for f in fields]},
        "marketStatus": {"enumValues": [{"name": s} for s in statuses]},
    }


class FakeTransport:
    def __init__(self, mutation_result=None):
        self.calls = []
        self.mutation_result = mutation_result or {"userErrors": []}

    def __call__(self, url, headers, body):
        self.calls.append((url, dict(headers), body))
        if url == sr.TOKEN_URL:
            return 200, json.dumps({"access_token": "tok", "expires_in": 86400})
        q = json.loads(body)
        op = "marketCreate" if "marketCreate" in q["query"] else "shopLocaleEnable"
        return 200, json.dumps({"data": {op: self.mutation_result}})


class PlanTests(unittest.TestCase):
    def test_plan_creates_four_draft_markets_and_three_locales(self):
        changes, notes, scopes, missing = ss.build_plan(make_state())
        markets = [c for c in changes if c["op"] == "marketCreate"]
        locales = [c for c in changes if c["op"] == "shopLocaleEnable"]
        self.assertEqual([m["variables"]["input"]["name"] for m in markets],
                         ["United Kingdom", "Netherlands", "Germany", "United States"])
        for m in markets:
            self.assertEqual(m["variables"]["input"]["status"], "DRAFT")
            self.assertIsNone(m["blocked"])
        gb = markets[0]["variables"]["input"]
        self.assertEqual(gb["conditions"]["regionsCondition"]["regions"], [{"countryCode": "GB"}])
        self.assertEqual(gb["currencySettings"]["baseCurrency"], "GBP")
        self.assertEqual([l["variables"]["locale"] for l in locales], ["en", "nl", "de"])
        self.assertEqual(missing, [])

    def test_existing_markets_and_locales_are_skipped(self):
        changes, notes, _, _ = ss.build_plan(make_state(markets=("Türkiye", "Germany"), locales=("tr", "en")))
        names = [c["variables"].get("input", {}).get("name") for c in changes if c["op"] == "marketCreate"]
        self.assertNotIn("Germany", names)
        self.assertNotIn("en", [c["variables"].get("locale") for c in changes])
        self.assertTrue(any("Germany" in n for n in notes))

    def test_missing_write_scope_blocks_changes(self):
        read_only = ["read_products", "read_markets", "read_locales", "read_publications"]
        changes, _, _, missing = ss.build_plan(make_state(scopes=read_only))
        self.assertTrue(all(c["blocked"] for c in changes))
        self.assertIn("write_markets", missing)
        self.assertIn("write_files", missing)

    def test_currency_not_enabled_gives_warning(self):
        _, notes, _, _ = ss.build_plan(make_state(currencies=("USD",)))
        self.assertTrue(any("GBP" in n and "UYARI" in n for n in notes))
        self.assertTrue(any("EUR" in n and "UYARI" in n for n in notes))

    def test_older_schema_falls_back_to_enabled_and_regions(self):
        changes, _, _, _ = ss.build_plan(make_state(fields=("name", "enabled", "regions")))
        inp = changes[0]["variables"]["input"]
        self.assertIs(inp["enabled"], False)
        self.assertEqual(inp["regions"], [{"countryCode": "GB"}])

    def test_market_skipped_when_it_cannot_be_created_inactive(self):
        changes, notes, _, _ = ss.build_plan(make_state(fields=("name", "conditions"), statuses=("ACTIVE",)))
        self.assertEqual([c for c in changes if c["op"] == "marketCreate"], [])
        self.assertTrue(any("pasif" in n for n in notes))

    def test_no_price_changes_planned(self):
        changes, notes, _, _ = ss.build_plan(make_state())
        self.assertEqual({c["op"] for c in changes}, {"marketCreate", "shopLocaleEnable"})
        self.assertTrue(any("Fiyat" in n for n in notes))


class SafetyTests(unittest.TestCase):
    def test_only_allowlisted_mutations_exist(self):
        self.assertEqual(set(ss.MUTATIONS), {"marketCreate", "shopLocaleEnable"})
        for text in ss.MUTATIONS.values():
            self.assertIsNone(ss.OFF_LIMITS.search(text))

    def test_unknown_operation_is_refused(self):
        t = FakeTransport()
        tm = sr.TokenManager("id", "secret", transport=t)
        with self.assertRaises(sr.ShopifyError):
            ss.run_mutation(tm, "productUpdate", {}, transport=t)
        self.assertEqual(t.calls, [])

    def test_state_query_is_read_only(self):
        self.assertIsNone(sr.FORBIDDEN.search(ss.STATE_QUERY))


class ApplyTests(unittest.TestCase):
    def _changes(self):
        changes, _, _, _ = ss.build_plan(make_state())
        return changes

    def test_declined_changes_send_no_request(self):
        t = FakeTransport()
        tm = sr.TokenManager("id", "secret", transport=t)
        applied = ss.apply(tm, self._changes(), ask=lambda _: "h", transport=t)
        self.assertEqual(applied, 0)
        self.assertEqual(t.calls, [])

    def test_confirmed_change_sends_allowlisted_mutation_with_token_header(self):
        t = FakeTransport()
        tm = sr.TokenManager("id", "secret", transport=t)
        answers = iter(["e"] + ["h"] * 20)
        applied = ss.apply(tm, self._changes(), ask=lambda _: next(answers), transport=t)
        self.assertEqual(applied, 1)
        url, headers, body = t.calls[-1]
        self.assertEqual(url, sr.GRAPHQL_URL)
        self.assertEqual(headers["X-Shopify-Access-Token"], "tok")
        self.assertNotIn("Authorization", headers)
        sent = json.loads(body)
        self.assertEqual(sent["query"], ss.MUTATIONS["marketCreate"])
        self.assertEqual(sent["variables"]["input"]["name"], "United Kingdom")

    def test_blocked_change_is_never_sent_even_if_confirmed(self):
        t = FakeTransport()
        tm = sr.TokenManager("id", "secret", transport=t)
        changes, _, _, _ = ss.build_plan(make_state(scopes=["read_markets"]))
        applied = ss.apply(tm, changes, ask=lambda _: "e", transport=t)
        self.assertEqual(applied, 0)
        self.assertEqual(t.calls, [])

    def test_user_errors_are_not_counted_as_applied(self):
        t = FakeTransport(mutation_result={"userErrors": [{"field": ["input"], "message": "Currency not enabled"}]})
        tm = sr.TokenManager("id", "secret", transport=t)
        answers = iter(["e"] + ["h"] * 20)
        applied = ss.apply(tm, self._changes(), ask=lambda _: next(answers), transport=t)
        self.assertEqual(applied, 0)


if __name__ == "__main__":
    unittest.main()
