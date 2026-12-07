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


if __name__ == "__main__":
    unittest.main()
