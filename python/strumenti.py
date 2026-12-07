#!/usr/bin/env python3
"""Strumenti di ricerca per Grok Locale.

Legge un JSON da stdin e scrive un JSON su stdout. La logica di ricerca è la
stessa di ~/Documents/llm-locale/digest.py: libreria ddgs, niente chiave API,
anni passati tolti dalla query, e un secondo tentativo se il primo è vuoto.

Comandi:
  {"cmd":"web_search","query":"...","max_results":5,"timelimit":"w"}
  {"cmd":"fetch_page","url":"https://..."}
"""

from __future__ import annotations

import json
import re
import sys
import time
from datetime import datetime
from typing import Any
from zoneinfo import ZoneInfo

FUSO = ZoneInfo("Europe/Rome")
MAX_CARATTERI_PAGINA = 8000
MAX_CARATTERI_SNIPPET = 500
MAX_RISULTATI_CAP = 8


def oggi() -> datetime:
    return datetime.now(FUSO)


def pulisci_query(query: str) -> str:
    """Toglie gli anni passati: i modelli locali tendono a scrivere 2024."""
    anno = oggi().year
    query = re.sub(
        r"\b(20\d\d)\b",
        lambda m: "" if int(m.group(1)) < anno else m.group(1),
        query or "",
    )
    return " ".join(query.split())


def web_search(query: str, max_results: int = 5, timelimit: str | None = None) -> dict[str, Any]:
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
    for indice, tentativo in enumerate(tentativi):
        try:
            risultati = list(DDGS().text(**tentativo) or [])
        except Exception as exc:  # ddgs alza DDGSException se un backend non trova nulla
            ultimo_errore = f"{type(exc).__name__}: {exc}"
            risultati = []
        if risultati:
            break
        if indice == 0:
            time.sleep(0.6)

    puliti = []
    for r in risultati[:n]:
        puliti.append(
            {
                "title": r.get("title") or "",
                "url": r.get("href") or r.get("url") or "",
                "snippet": (r.get("body") or r.get("content") or "")[:MAX_CARATTERI_SNIPPET],
            }
        )
    if not puliti:
        return {
            "query": query,
            "results": [],
            "nota": f"Nessun risultato ({ultimo_errore or 'vuoto'}). Prova una query più corta, senza anni.",
        }
    return {"query": query, "results": puliti}


def fetch_page(url: str) -> dict[str, Any]:
    from ddgs import DDGS

    url = (url or "").strip()
    if not url.startswith("http://") and not url.startswith("https://"):
        return {"error": "URL non valido. Serve un indirizzo http o https."}
    try:
        risultato = DDGS().extract(url, fmt="text_markdown")
    except TypeError:
        risultato = DDGS().extract(url)
    if not isinstance(risultato, dict):
        testo = str(risultato)
        return {
            "url": url,
            "content": testo[:MAX_CARATTERI_PAGINA],
            "truncated": len(testo) > MAX_CARATTERI_PAGINA,
        }
    contenuto_grezzo = risultato.get("content") or risultato.get("text") or ""
    if isinstance(contenuto_grezzo, bytes):
        contenuto_grezzo = contenuto_grezzo.decode("utf-8", errors="replace")
    testo = str(contenuto_grezzo)
    return {
        "url": str(risultato.get("url") or url),
        "title": str(risultato.get("title") or ""),
        "content": testo[:MAX_CARATTERI_PAGINA],
        "truncated": len(testo) > MAX_CARATTERI_PAGINA,
    }


def esegui(richiesta: dict[str, Any]) -> dict[str, Any]:
    cmd = richiesta.get("cmd")
    if cmd == "web_search":
        return web_search(
            query=str(richiesta.get("query") or ""),
            max_results=int(richiesta.get("max_results") or 5),
            timelimit=richiesta.get("timelimit"),
        )
    if cmd == "fetch_page":
        return fetch_page(str(richiesta.get("url") or ""))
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
