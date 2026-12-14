"""Checks python/search_tools.py: queries, time zone, news, page length and refused addresses."""

import os
import pathlib
import sys
import time
import types
import unittest
from datetime import datetime, timedelta, timezone
from unittest import mock

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[1] / "python"))
import search_tools  # noqa: E402


class Language(unittest.TestCase):
    def test_page_errors_follow_the_language(self):
        request = {"cmd": "fetch_page", "url": "http://localhost", "lingua": "en"}
        # No client is needed: the address is refused before asking for the page.
        with mock.patch.object(search_tools, "_client", return_value=None):
            self.assertEqual(
                search_tools.run(request)["error"], "Only public pages can be read, not addresses of the home network."
            )
        self.assertEqual(search_tools.in_language("La pagina ha risposto 404.", "en"), "The page answered 404.")
        self.assertEqual(search_tools.in_language("Troppi reindirizzamenti.", "it"), "Troppi reindirizzamenti.")


class Query(unittest.TestCase):
    def test_drops_past_years(self):
        year = search_tools.today().year
        self.assertEqual(search_tools.clean_query(f"notizie 2020 energia {year}"), f"notizie energia {year}")


@unittest.skipUnless(hasattr(time, "tzset"), "su Windows il fuso non si cambia da dentro il processo")
class TimeZone(unittest.TestCase):
    def test_the_computer_one_counts(self):
        # In the POSIX form the sign is reversed: XXX-14 is fourteen hours ahead.
        for tz, hours in (("XXX-14", 14), ("XXX+11", -11)):
            try:
                with self.subTest(tz=tz), mock.patch.dict(os.environ, {"TZ": tz}):
                    time.tzset()
                    utc = datetime.now(timezone.utc).replace(tzinfo=None)
                    gap = search_tools.today() - utc - timedelta(hours=hours)
                    self.assertLess(abs(gap.total_seconds()), 5)
            finally:
                time.tzset()


def fake_ddgs(news_results, web_results):
    """
    A fake ddgs module that notes which engine is asked.

    Args:
        news_results: What a news search returns.
        web_results: What a web search returns.

    Returns:
        The fake module and the list of calls, "news" or "text".
    """
    calls = []

    class DDGS:
        def news(self, **kwargs):
            calls.append("news")
            return news_results

        def text(self, **kwargs):
            calls.append("text")
            return web_results

    return types.SimpleNamespace(DDGS=DDGS), calls


class News(unittest.TestCase):
    def search(self, articles, pages, **options):
        """
        Searches with the fake ddgs and no pauses.

        Args:
            articles: What the news return.
            pages: What the web returns.
            options: Passed on to web_search.

        Returns:
            The result and the list of engines asked.
        """
        module, calls = fake_ddgs(articles, pages)
        with mock.patch.dict(sys.modules, {"ddgs": module}), mock.patch("time.sleep"):
            return search_tools.web_search("energia", **options), calls

    def test_articles_have_their_day(self):
        article = {"title": "T", "url": "https://a.it", "body": "b", "date": "2026-12-07T08:30:00+00:00", "source": "A"}
        result, calls = self.search([article], [], news=True)
        self.assertEqual(calls, ["news"])
        self.assertEqual((result["results"][0]["date"], result["results"][0]["source"]), ("2026-12-07", "A"))

    def test_drops_labels_from_the_date(self):
        self.assertEqual(search_tools.article_date("Opinion19 ore fa"), "19 ore fa")
        self.assertEqual(search_tools.article_date(None), "")

    def test_without_articles_searches_the_web(self):
        result, calls = self.search([], [{"title": "P", "href": "https://b.it", "body": "b"}], news=True)
        self.assertEqual(calls, ["news", "news", "text"])
        self.assertNotIn("date", result["results"][0])

    def test_usually_searches_only_the_web(self):
        _, calls = self.search([], [{"title": "P", "href": "https://b.it"}])
        self.assertEqual(calls, ["text"])


class PageLength(unittest.TestCase):
    def test_cuts_as_much_as_asked(self):
        response = FakeResponse(200)
        response.text_markdown = "x" * 5000
        client = FakeClient({"https://93.184.215.14/": response})
        result = search_tools.fetch_page("https://93.184.215.14/", client, max_chars=3000)
        self.assertEqual((len(result["content"]), result["truncated"]), (3000, True))


class FocusedPage(unittest.TestCase):
    def setUp(self):
        filler = "\n\n".join(f"Paragrafo {n} di riempimento senza niente di utile. " * 6 for n in range(40))
        self.page = "Introduzione alla guida.\n\n" + filler + "\n\nIl prezzo del biglietto è 12 euro.\n\n" + filler

    def test_keeps_the_start_and_the_paragraphs_about_the_question(self):
        text, focused = search_tools.focused_text(self.page, "Quanto costa il biglietto? prezzo", 3000)
        self.assertTrue(focused)
        self.assertTrue(text.startswith("Introduzione alla guida."))
        self.assertIn("Il prezzo del biglietto è 12 euro.", text)
        self.assertIn("[...]", text)
        self.assertLessEqual(len(text), 3000)

    def test_a_short_page_or_no_focus_is_only_cut(self):
        self.assertEqual(search_tools.focused_text("breve", "prezzo", 3000), ("breve", False))
        self.assertEqual(search_tools.focused_text(self.page, "", 3000), (self.page[:3000], False))

    def test_accents_do_not_matter(self):
        text, _ = search_tools.focused_text(self.page.replace("prezzo", "prèzzo"), "prezzo biglietto", 3000)
        self.assertIn("12 euro", text)


class PublicPagesOnly(unittest.TestCase):
    def test_refuses_this_computer_and_the_home_network(self):
        for url in (
            "http://127.0.0.1:8787/api/archivio",
            "http://localhost/",
            "http://lume.local:8787/",
            "http://192.168.1.1/",
            "http://[::1]/",
            "file:///etc/hosts",
            "http://utente:segreto@example.com/",
        ):
            with self.subTest(url=url):
                self.assertIsNotNone(search_tools.public_page_error(url))

    def test_accepts_a_public_address(self):
        self.assertIsNone(search_tools.public_page_error("https://93.184.215.14/"))


class FakeResponse:
    """A fake HTTP response, with only what download and fetch_page read."""
    def __init__(self, status, location="", text="<title>Un &amp; titolo</title>"):
        self.status_code = status
        self.headers = {"location": location} if location else {}
        self.text = text
        self.text_markdown = "contenuto"


class FakeClient:
    """A fake client that answers from a dictionary and notes the addresses asked."""
    def __init__(self, responses):
        self.responses = responses
        self.asked = []

    def get(self, url):
        self.asked.append(url)
        return self.responses[url]


class Redirects(unittest.TestCase):
    def test_does_not_follow_a_jump_to_this_computer(self):
        client = FakeClient({"https://93.184.215.14/": FakeResponse(302, "http://127.0.0.1:8787/api/archivio")})
        result = search_tools.fetch_page("https://93.184.215.14/", client)
        self.assertIn("error", result)
        self.assertEqual(client.asked, ["https://93.184.215.14/"])

    def test_follows_a_public_jump_and_reads_the_title(self):
        client = FakeClient(
            {
                "https://93.184.215.14/": FakeResponse(301, "/nuovo"),
                "https://93.184.215.14/nuovo": FakeResponse(200),
            }
        )
        result = search_tools.fetch_page("https://93.184.215.14/", client)
        self.assertEqual(result["url"], "https://93.184.215.14/nuovo")
        self.assertEqual(result["title"], "Un & titolo")

    def test_refuses_tailscale_addresses(self):
        self.assertIsNotNone(search_tools.public_page_error("http://100.101.102.103/"))
        self.assertIsNotNone(search_tools.public_page_error("http://[::ffff:127.0.0.1]/"))


class SearxngSearch(unittest.TestCase):
    """The person's own SearXNG server goes first, and DuckDuckGo takes over if it is silent."""

    def test_results_are_used_and_duckduckgo_is_left_alone(self):
        body = b'{"results": [{"title": "T", "url": "https://a.example/", "content": "C", "engine": "x"}]}'
        response = mock.MagicMock()
        response.__enter__.return_value.read.return_value = body
        with mock.patch("urllib.request.urlopen", return_value=response) as opened:
            out = search_tools.web_search("gatti", searxng="http://casa:8080", news=True, timelimit="w")
        self.assertEqual(out["results"][0]["url"], "https://a.example/")
        url = opened.call_args[0][0].full_url
        self.assertIn("categories=news", url)
        self.assertIn("time_range=week", url)

    def test_a_server_that_fails_gives_no_results_to_fall_back_on(self):
        with mock.patch("urllib.request.urlopen", side_effect=OSError("down")):
            self.assertEqual(search_tools.searxng_search("http://casa:8080", "x", 3, None, False, "it"), [])


if __name__ == "__main__":
    unittest.main()
