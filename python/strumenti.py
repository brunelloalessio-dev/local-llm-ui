#!/usr/bin/env python3
"""Strumenti di ricerca per Fioca.

Legge un JSON da stdin e scrive un JSON su stdout. La logica di ricerca è la
stessa di ~/Documents/llm-locale/digest.py: libreria ddgs, niente chiave API,
anni passati tolti dalla query, e un secondo tentativo se il primo è vuoto.

Comandi:
  {"cmd":"web_search","query":"...","max_results":5,"timelimit":"w","notizie":false}
  {"cmd":"fetch_page","url":"https://...","max_caratteri":8000}
"""

from __future__ import annotations

import html
import ipaddress
import json
import re
import socket
import sys
import time
from datetime import datetime
from typing import Any
from urllib.parse import urljoin, urlparse

MAX_CARATTERI_PAGINA = 8000
MAX_CARATTERI_SNIPPET = 500
MAX_RISULTATI_CAP = 8
MAX_REINDIRIZZAMENTI = 5


def oggi() -> datetime:
    # L'ora del computer, senza zoneinfo: su Windows vorrebbe la libreria tzdata.
    return datetime.now()


def pulisci_query(query: str) -> str:
    """Toglie gli anni passati: i modelli locali tendono a scrivere 2024."""
    anno = oggi().year
    query = re.sub(
        r"\b(20\d\d)\b",
        lambda m: "" if int(m.group(1)) < anno else m.group(1),
        query or "",
    )
    return " ".join(query.split())


def data_articolo(valore: Any) -> str:
    """Solo il giorno: l'ora non serve e ogni motore ha il suo fuso."""
    testo = str(valore or "").strip()
    if re.match(r"\d{4}-\d{2}-\d{2}", testo):
        return testo[:10]
    # A volte arriva «19 ore fa» con un'etichetta attaccata davanti.
    quanto = re.search(r"\d+\s*[a-zàèéìòù]+\s+(?:fa|ago)\b", testo, re.IGNORECASE)
    return quanto.group(0) if quanto else testo[:40]


def web_search(
    query: str, max_results: int = 5, timelimit: str | None = None, notizie: bool = False
) -> dict[str, Any]:
    from ddgs import DDGS

    n = max(1, min(int(max_results or 5), MAX_RISULTATI_CAP))
    query = pulisci_query(query)
    if not query:
        return {"query": "", "results": [], "nota": "Query vuota."}

    base: dict[str, Any] = {
        "query": query,
        "region": "it-it",
        "max_results": n,
        "safesearch": "moderate",
    }
    if timelimit in {"d", "w", "m", "y"}:
        base["timelimit"] = timelimit

    # Primo tentativo con la regione italiana. Se è vuoto, si riprova in
    # worldwide e senza filtro temporale, come chiesto dall'app.
    tentativi = [base]
    ripiego = {k: v for k, v in base.items() if k != "timelimit"}
    ripiego["region"] = "wt-wt"
    tentativi.append(ripiego)

    risultati: list[dict[str, Any]] = []
    ultimo_errore = ""
    # Tra gli articoli ogni risultato ha la data. Se lì non c'è niente, si cerca nel web.
    for motore in ("news", "text") if notizie else ("text",):
        for indice, tentativo in enumerate(tentativi):
            try:
                risultati = list(getattr(DDGS(), motore)(**tentativo) or [])
            except Exception as exc:  # ddgs alza DDGSException se un backend non trova nulla
                ultimo_errore = f"{type(exc).__name__}: {exc}"
                risultati = []
            if risultati:
                break
            if indice == 0:
                time.sleep(0.6)
        if risultati:
            break

    puliti = []
    for r in risultati[:n]:
        voce = {
            "title": r.get("title") or "",
            "url": r.get("href") or r.get("url") or "",
            "snippet": (r.get("body") or r.get("content") or "")[:MAX_CARATTERI_SNIPPET],
        }
        if data_articolo(r.get("date")):
            voce["date"] = data_articolo(r.get("date"))
        if r.get("source"):
            voce["source"] = str(r["source"])[:60]
        puliti.append(voce)
    if not puliti:
        return {
            "query": query,
            "results": [],
            "nota": f"Nessun risultato ({ultimo_errore or 'vuoto'}). Prova una query più corta, senza anni.",
        }
    return {"query": query, "results": puliti}


def _interno(ip: str) -> bool:
    try:
        indirizzo = ipaddress.ip_address(ip.split("%", 1)[0])
    except ValueError:
        return True
    mappato = getattr(indirizzo, "ipv4_mapped", None)
    if mappato is not None:
        indirizzo = mappato
    # is_global esclude anche 100.64.0.0/10, gli indirizzi di Tailscale.
    return (
        not indirizzo.is_global
        or indirizzo.is_multicast
        or indirizzo.is_reserved
        or indirizzo.is_unspecified
    )


def pagina_pubblica(url: str) -> str | None:
    """Errore se l'URL non è una pagina http o https su un host pubblico."""
    try:
        pezzi = urlparse((url or "").strip())
    except ValueError:
        return "URL non valido. Serve un indirizzo http o https."
    if pezzi.scheme not in {"http", "https"} or not pezzi.hostname:
        return "URL non valido. Serve un indirizzo http o https."
    if pezzi.username or pezzi.password:
        return "URL non valido. Serve un indirizzo http o https."
    host = pezzi.hostname.strip("[]").lower().rstrip(".")
    if (
        not host
        or host in {"localhost", "metadata.google.internal", "metadata.internal"}
        or host.endswith(".local")
        or host.endswith(".internal")
        or host.endswith(".localhost")
    ):
        return "Si leggono solo pagine pubbliche, non indirizzi della rete di casa."
    try:
        letterale = ipaddress.ip_address(host)
    except ValueError:
        letterale = None
    if letterale is not None:
        if _interno(str(letterale)):
            return "Si leggono solo pagine pubbliche, non indirizzi della rete di casa."
        return None
    if re.fullmatch(r"\d+", host):
        return "URL non valido. Serve un indirizzo http o https."
    precedente = socket.getdefaulttimeout()
    socket.setdefaulttimeout(4)
    try:
        trovati = socket.getaddrinfo(host, pezzi.port or (443 if pezzi.scheme == "https" else 80), type=socket.SOCK_STREAM)
    except socket.gaierror:
        return "Questo indirizzo non si risolve."
    finally:
        socket.setdefaulttimeout(precedente)
    if not trovati:
        return "Questo indirizzo non si risolve."
    for riga in trovati:
        if _interno(str(riga[4][0])):
            return "Si leggono solo pagine pubbliche, non indirizzi della rete di casa."
    return None


def _cliente():
    import primp

    # I reindirizzamenti li segue scarica(), uno alla volta, per ricontrollarli.
    return primp.Client(impersonate="random", impersonate_os="random", follow_redirects=False, timeout=10)


def scarica(url: str, cliente: Any) -> tuple[str, Any]:
    """Segue la catena a mano: un sito pubblico non deve portare sul Mac o sul router."""
    for _ in range(MAX_REINDIRIZZAMENTI + 1):
        rifiuto = pagina_pubblica(url)
        if rifiuto:
            raise ValueError(rifiuto)
        risposta = cliente.get(url)
        if risposta.status_code in {301, 302, 303, 307, 308}:
            destinazione = risposta.headers.get("location")
            if not destinazione:
                raise ValueError("La pagina rimanda altrove senza dire dove.")
            url = urljoin(url, destinazione)
            continue
        if risposta.status_code != 200:
            raise ValueError(f"La pagina ha risposto {risposta.status_code}.")
        return url, risposta
    raise ValueError("Troppi reindirizzamenti.")


def fetch_page(url: str, cliente: Any = None, max_caratteri: int = MAX_CARATTERI_PAGINA) -> dict[str, Any]:
    url = (url or "").strip()
    massimo = max(500, min(int(max_caratteri or MAX_CARATTERI_PAGINA), MAX_CARATTERI_PAGINA))
    try:
        finale, risposta = scarica(url, cliente or _cliente())
    except ValueError as exc:
        return {"error": str(exc)}
    testo = str(risposta.text_markdown or "")
    titolo = re.search(r"<title[^>]*>(.*?)</title>", str(risposta.text or "")[:20000], re.IGNORECASE | re.DOTALL)
    return {
        "url": finale,
        "title": " ".join(html.unescape(titolo.group(1)).split())[:200] if titolo else "",
        "content": testo[:massimo],
        "truncated": len(testo) > massimo,
    }


def esegui(richiesta: dict[str, Any]) -> dict[str, Any]:
    cmd = richiesta.get("cmd")
    if cmd == "web_search":
        return web_search(
            query=str(richiesta.get("query") or ""),
            max_results=int(richiesta.get("max_results") or 5),
            timelimit=richiesta.get("timelimit"),
            notizie=richiesta.get("notizie") is True,
        )
    if cmd == "fetch_page":
        return fetch_page(str(richiesta.get("url") or ""), max_caratteri=richiesta.get("max_caratteri"))
    return {"error": f"Comando sconosciuto: {cmd}"}


def main() -> int:
    grezzo = sys.stdin.read()
    try:
        richiesta = json.loads(grezzo or "{}")
    except json.JSONDecodeError as exc:
        sys.stdout.write(json.dumps({"error": f"JSON non valido: {exc}"}, ensure_ascii=False))
        return 1
    if not isinstance(richiesta, dict):
        sys.stdout.write(json.dumps({"error": "La richiesta deve essere un oggetto JSON."}, ensure_ascii=False))
        return 1
    try:
        risultato = esegui(richiesta)
    except Exception as exc:  # noqa: BLE001 — l'errore torna al modello, non deve far crashare l'app
        risultato = {"error": f"{type(exc).__name__}: {exc}"}
    sys.stdout.write(json.dumps(risultato, ensure_ascii=False))
    return 0


if __name__ == "__main__":
    sys.exit(main())
