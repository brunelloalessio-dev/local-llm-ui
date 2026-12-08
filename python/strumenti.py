#!/usr/bin/env python3
"""Search tools for Fioca.

Reads a JSON object from stdin and writes a JSON object to stdout. The search logic is the same as in
~/Documents/llm-locale/digest.py: the ddgs library, no API key, past years removed from the query, and
a second attempt if the first one comes back empty.

Commands:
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

# Limits on what goes to the model: a local one has little room for context.
MAX_CARATTERI_PAGINA = 8000
MAX_CARATTERI_SNIPPET = 500
MAX_RISULTATI_CAP = 8
MAX_REINDIRIZZAMENTI = 5


def oggi() -> datetime:
    """The current date and time of the computer.

    ! Without zoneinfo: on Windows it would need the tzdata library.

    Returns:
        The local time.
    """
    return datetime.now()


def pulisci_query(query: str) -> str:
    """Removes past years from a query: local models tend to write 2024.

    Args:
        query: What the model asked to search for.

    Returns:
        The query without past years and with single spaces.

    Example:
        pulisci_query("prezzi  2020 benzina")  # "prezzi benzina"
    """
    anno = oggi().year
    query = re.sub(
        r"\b(20\d\d)\b",
        lambda m: "" if int(m.group(1)) < anno else m.group(1),
        query or "",
    )
    return " ".join(query.split())


def data_articolo(valore: Any) -> str:
    """Date of an article, only the day: the time is not needed and each engine has its own time zone.

    Args:
        valore: Date as the engine gives it, in any form, or None.

    Returns:
        "2026-03-01", or words such as "19 ore fa", or the first 40 characters; "" if there is none.
    """
    testo = str(valore or "").strip()
    if re.match(r"\d{4}-\d{2}-\d{2}", testo):
        return testo[:10]
    # A volte arriva «19 ore fa» con un'etichetta attaccata davanti.
    quanto = re.search(r"\d+\s*[a-zàèéìòù]+\s+(?:fa|ago)\b", testo, re.IGNORECASE)
    return quanto.group(0) if quanto else testo[:40]


def web_search(
    query: str, max_results: int = 5, timelimit: str | None = None, notizie: bool = False
) -> dict[str, Any]:
    """Searches the web or the news with DuckDuckGo (ddgs).

    Args:
        query: Words to search for.
        max_results: How many results, from 1 to MAX_RISULTATI_CAP.
        timelimit: "d", "w", "m" or "y" for the last day, week, month or year; None for any time.
        notizie: True to search the news first.

    Returns:
        {"query", "results"}, each result with "title", "url", "snippet" and, if known, "date" and
        "source". With no results there is also "nota", which tells the model what to try.
    """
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

    # First attempt in the Italian region. If it is empty, try again worldwide and with no time
    # filter, as the app asks.
    tentativi = [base]
    ripiego = {k: v for k, v in base.items() if k != "timelimit"}
    ripiego["region"] = "wt-wt"
    tentativi.append(ripiego)

    risultati: list[dict[str, Any]] = []
    ultimo_errore = ""
    # Every news result has a date. If there is nothing there, search the web.
    for motore in ("news", "text") if notizie else ("text",):
        for indice, tentativo in enumerate(tentativi):
            try:
                risultati = list(getattr(DDGS(), motore)(**tentativo) or [])
            # ddgs raises DDGSException when a backend finds nothing.
            except Exception as exc:
                ultimo_errore = f"{type(exc).__name__}: {exc}"
                risultati = []
            if risultati:
                break
            # A short pause before the second attempt, not to hit the engine twice in a row.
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
    """Whether an IP address must not be reached: home network, this computer and other special ranges.

    Args:
        ip: IPv4 or IPv6 address, possibly with a zone ("%en0").

    Returns:
        True if it is not a public address. Also True if it cannot be read: when in doubt, refuse.
    """
    try:
        indirizzo = ipaddress.ip_address(ip.split("%", 1)[0])
    except ValueError:
        return True
    # An IPv4 address written as IPv6 is judged as the IPv4 it stands for.
    mappato = getattr(indirizzo, "ipv4_mapped", None)
    if mappato is not None:
        indirizzo = mappato
    # ! is_global also excludes 100.64.0.0/10, the Tailscale addresses.
    return (
        not indirizzo.is_global
        or indirizzo.is_multicast
        or indirizzo.is_reserved
        or indirizzo.is_unspecified
    )


def pagina_pubblica(url: str) -> str | None:
    """Checks that a URL is an http or https page on a public host.

    ! The model chooses the URL, and a web page can suggest it: this is what keeps it away from the
    computer and the home network.

    Args:
        url: Address to check.

    Returns:
        None if it can be read, otherwise the error, in Italian.

    Example:
        pagina_pubblica("http://192.168.1.1")  # "Si leggono solo pagine pubbliche, ..."
    """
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
    # A host made only of digits is an IP address written in disguise.
    if re.fullmatch(r"\d+", host):
        return "URL non valido. Serve un indirizzo http o https."
    # The name is resolved to check where it really points.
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
    """HTTP client that looks like a browser.

    Returns:
        A primp client that does not follow redirects.
    """
    import primp

    # ! Redirects are followed by scarica(), one at a time, to check each again.
    return primp.Client(impersonate="random", impersonate_os="random", follow_redirects=False, timeout=10)


def scarica(url: str, cliente: Any) -> tuple[str, Any]:
    """Downloads a page, following redirects by hand.

    ! A public site must not lead to the computer or the router: every step is checked.

    Args:
        url: Address to read.
        cliente: Object with a get(url) method, such as the primp client.

    Returns:
        The final address and the response.

    Raises:
        ValueError: With a message in Italian, if the page cannot be read.
    """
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
    """Reads a page as Markdown.

    Args:
        url: Address to read.
        cliente: Client to use; None creates one. Tests pass a fake one.
        max_caratteri: Characters of text to keep, from 500 to MAX_CARATTERI_PAGINA.

    Returns:
        {"url", "title", "content", "truncated"}, or {"error"}.
    """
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
    """Runs one command of the request.

    Args:
        richiesta: Object with "cmd" and its fields.

    Returns:
        The result of the command, or {"error"}.
    """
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
    """Reads one request from stdin and writes the answer to stdout.

    Returns:
        Exit code: 1 if the request is not a JSON object, otherwise 0, also when the command fails.
    """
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
    # The error goes back to the model: it must not crash the app.
    except Exception as exc:  # noqa: BLE001
        risultato = {"error": f"{type(exc).__name__}: {exc}"}
    sys.stdout.write(json.dumps(risultato, ensure_ascii=False))
    return 0


if __name__ == "__main__":
    sys.exit(main())
