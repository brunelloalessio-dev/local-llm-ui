import pathlib
import sys
import unittest

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[1] / "python"))
import strumenti  # noqa: E402


class Query(unittest.TestCase):
    def test_toglie_gli_anni_passati(self):
        anno = strumenti.oggi().year
        self.assertEqual(strumenti.pulisci_query(f"notizie 2020 energia {anno}"), f"notizie energia {anno}")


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
                self.assertIsNotNone(strumenti.pagina_pubblica(url))

    def test_accetta_un_indirizzo_pubblico(self):
        self.assertIsNone(strumenti.pagina_pubblica("https://93.184.215.14/"))


class Risposta:
    def __init__(self, codice, location="", testo="<title>Un &amp; titolo</title>"):
        self.status_code = codice
        self.headers = {"location": location} if location else {}
        self.text = testo
        self.text_markdown = "contenuto"


class Cliente:
    def __init__(self, risposte):
        self.risposte = risposte
        self.chiesti = []

    def get(self, url):
        self.chiesti.append(url)
        return self.risposte[url]


class Reindirizzamenti(unittest.TestCase):
    def test_non_segue_un_salto_verso_il_mac(self):
        cliente = Cliente({"https://93.184.215.14/": Risposta(302, "http://127.0.0.1:8787/api/archivio")})
        esito = strumenti.fetch_page("https://93.184.215.14/", cliente)
        self.assertIn("error", esito)
        self.assertEqual(cliente.chiesti, ["https://93.184.215.14/"])

    def test_segue_un_salto_pubblico_e_legge_il_titolo(self):
        cliente = Cliente(
            {
                "https://93.184.215.14/": Risposta(301, "/nuovo"),
                "https://93.184.215.14/nuovo": Risposta(200),
            }
        )
        esito = strumenti.fetch_page("https://93.184.215.14/", cliente)
        self.assertEqual(esito["url"], "https://93.184.215.14/nuovo")
        self.assertEqual(esito["title"], "Un & titolo")

    def test_rifiuta_gli_indirizzi_di_tailscale(self):
        self.assertIsNotNone(strumenti.pagina_pubblica("http://100.101.102.103/"))
        self.assertIsNotNone(strumenti.pagina_pubblica("http://[::ffff:127.0.0.1]/"))


if __name__ == "__main__":
    unittest.main()
