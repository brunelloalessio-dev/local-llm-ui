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


class Query(unittest.TestCase):
    def test_toglie_gli_anni_passati(self):
        anno = search_tools.today().year
        self.assertEqual(search_tools.clean_query(f"notizie 2020 energia {anno}"), f"notizie energia {anno}")


@unittest.skipUnless(hasattr(time, "tzset"), "su Windows il fuso non si cambia da dentro il processo")
class Fuso(unittest.TestCase):
    def test_vale_quello_del_computer(self):
        # In the POSIX form the sign is reversed: XXX-14 is fourteen hours ahead.
        for tz, ore in (("XXX-14", 14), ("XXX+11", -11)):
            try:
                with self.subTest(tz=tz), mock.patch.dict(os.environ, {"TZ": tz}):
                    time.tzset()
                    utc = datetime.now(timezone.utc).replace(tzinfo=None)
                    scarto = search_tools.today() - utc - timedelta(hours=ore)
                    self.assertLess(abs(scarto.total_seconds()), 5)
            finally:
                time.tzset()


def finto_ddgs(notizie, web):
    """
    A fake ddgs module that notes which engine is asked.

    Args:
        notizie: What a news search returns.
        web: What a web search returns.

    Returns:
        The fake module and the list of calls, "news" or "text".
    """
    chiamate = []

    class DDGS:
        def news(self, **kwargs):
            chiamate.append("news")
            return notizie

        def text(self, **kwargs):
            chiamate.append("text")
            return web

    return types.SimpleNamespace(DDGS=DDGS), chiamate


class Notizie(unittest.TestCase):
    def cerca(self, articoli, pagine, **opzioni):
        """
        Searches with the fake ddgs and no pauses.

        Args:
            articoli: What the news return.
            pagine: What the web returns.
            opzioni: Passed on to web_search.

        Returns:
            The result and the list of engines asked.
        """
        modulo, chiamate = finto_ddgs(articoli, pagine)
        with mock.patch.dict(sys.modules, {"ddgs": modulo}), mock.patch("time.sleep"):
            return search_tools.web_search("energia", **opzioni), chiamate

    def test_gli_articoli_hanno_il_giorno(self):
        articolo = {"title": "T", "url": "https://a.it", "body": "b", "date": "2026-12-07T08:30:00+00:00", "source": "A"}
        esito, chiamate = self.cerca([articolo], [], news=True)
        self.assertEqual(chiamate, ["news"])
        self.assertEqual((esito["results"][0]["date"], esito["results"][0]["source"]), ("2026-12-07", "A"))

    def test_toglie_le_etichette_dalla_data(self):
        self.assertEqual(search_tools.article_date("Opinion19 ore fa"), "19 ore fa")
        self.assertEqual(search_tools.article_date(None), "")

    def test_senza_articoli_cerca_nel_web(self):
        esito, chiamate = self.cerca([], [{"title": "P", "href": "https://b.it", "body": "b"}], news=True)
        self.assertEqual(chiamate, ["news", "news", "text"])
        self.assertNotIn("date", esito["results"][0])

    def test_di_solito_cerca_solo_nel_web(self):
        _, chiamate = self.cerca([], [{"title": "P", "href": "https://b.it"}])
        self.assertEqual(chiamate, ["text"])


class LunghezzaPagina(unittest.TestCase):
    def test_taglia_quanto_chiesto(self):
        risposta = Risposta(200)
        risposta.text_markdown = "x" * 5000
        cliente = Cliente({"https://93.184.215.14/": risposta})
        esito = search_tools.fetch_page("https://93.184.215.14/", cliente, max_chars=3000)
        self.assertEqual((len(esito["content"]), esito["truncated"]), (3000, True))


class SoloPaginePubbliche(unittest.TestCase):
    def test_rifiuta_il_mac_e_la_rete_di_casa(self):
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

    def test_accetta_un_indirizzo_pubblico(self):
        self.assertIsNone(search_tools.public_page_error("https://93.184.215.14/"))


class Risposta:
    """A fake HTTP response, with only what download and fetch_page read."""
    def __init__(self, codice, location="", testo="<title>Un &amp; titolo</title>"):
        self.status_code = codice
        self.headers = {"location": location} if location else {}
        self.text = testo
        self.text_markdown = "contenuto"


class Cliente:
    """A fake client that answers from a dictionary and notes the addresses asked."""
    def __init__(self, risposte):
        self.risposte = risposte
        self.chiesti = []

    def get(self, url):
        self.chiesti.append(url)
        return self.risposte[url]


class Reindirizzamenti(unittest.TestCase):
    def test_non_segue_un_salto_verso_il_mac(self):
        cliente = Cliente({"https://93.184.215.14/": Risposta(302, "http://127.0.0.1:8787/api/archivio")})
        esito = search_tools.fetch_page("https://93.184.215.14/", cliente)
        self.assertIn("error", esito)
        self.assertEqual(cliente.chiesti, ["https://93.184.215.14/"])

    def test_segue_un_salto_pubblico_e_legge_il_titolo(self):
        cliente = Cliente(
            {
                "https://93.184.215.14/": Risposta(301, "/nuovo"),
                "https://93.184.215.14/nuovo": Risposta(200),
            }
        )
        esito = search_tools.fetch_page("https://93.184.215.14/", cliente)
        self.assertEqual(esito["url"], "https://93.184.215.14/nuovo")
        self.assertEqual(esito["title"], "Un & titolo")

    def test_rifiuta_gli_indirizzi_di_tailscale(self):
        self.assertIsNotNone(search_tools.public_page_error("http://100.101.102.103/"))
        self.assertIsNotNone(search_tools.public_page_error("http://[::ffff:127.0.0.1]/"))


if __name__ == "__main__":
    unittest.main()
