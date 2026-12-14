#!/usr/bin/env python3
"""Search tools for Fioca.

Reads a JSON object from stdin and writes a JSON object to stdout. The search logic is the same as in
~/Documents/llm-locale/digest.py: the ddgs library, no API key, past years removed from the query, and
a second attempt if the first one comes back empty.

Commands:
  {"cmd":"web_search","query":"...","max_results":5,"timelimit":"w","notizie":false}
  {"cmd":"fetch_page","url":"https://...","max_caratteri":8000}

Both take "lingua" ("it" or "en"): it picks the region searched first and the language of page errors.
"""

from __future__ import annotations

import html
import ipaddress
import json
import re
import socket
import sys
import time
import unicodedata
from datetime import datetime
from typing import Any
from urllib.parse import urljoin, urlparse

# Limits on what goes to the model: a local one has little room for context.
MAX_PAGE_CHARS = 8000
MAX_SNIPPET_CHARS = 500
MAX_RESULTS_CAP = 8
MAX_REDIRECTS = 5

# Page errors are written in Italian where they arise; this is how they read in English.
ENGLISH_ERRORS = {
    "URL non valido. Serve un indirizzo http o https.": "Invalid URL. An http or https address is needed.",
    "Si leggono solo pagine pubbliche, non indirizzi della rete di casa.": "Only public pages can be read, not addresses of the home network.",
    "Questo indirizzo non si risolve.": "This address does not resolve.",
    "La pagina rimanda altrove senza dire dove.": "The page redirects without saying where.",
    "Troppi reindirizzamenti.": "Too many redirects.",
}


def in_language(message: str, language: str) -> str:
    """Says a page error in the language of Fioca.

    Args:
        message: Error in Italian.
        language: "it" or "en".

    Returns:
        The English wording if asked and known, otherwise the message as it is.

    Example:
        in_language("Troppi reindirizzamenti.", "en")  # "Too many redirects."
    """
    if language != "en":
        return message
    status = re.fullmatch(r"La pagina ha risposto (\d+)\.", message)
    if status:
        return f"The page answered {status.group(1)}."
    return ENGLISH_ERRORS.get(message, message)


def today() -> datetime:
    """The current date and time of the computer.

    ! Without zoneinfo: on Windows it would need the tzdata library.

    Returns:
        The local time.
    """
    return datetime.now()


def clean_query(query: str) -> str:
    """Removes past years from a query: local models tend to write 2024.

    Args:
        query: What the model asked to search for.

    Returns:
        The query without past years and with single spaces.

    Example:
        clean_query("prezzi  2020 benzina")  # "prezzi benzina"
    """
    year = today().year
    query = re.sub(
        r"\b(20\d\d)\b",
        lambda m: "" if int(m.group(1)) < year else m.group(1),
        query or "",
    )
    return " ".join(query.split())


def article_date(value: Any) -> str:
    """Date of an article, only the day: the time is not needed and each engine has its own time zone.

    Args:
        value: Date as the engine gives it, in any form, or None.

    Returns:
        "2026-03-01", or words such as "19 ore fa", or the first 40 characters; "" if there is none.
    """
    text = str(value or "").strip()
    if re.match(r"\d{4}-\d{2}-\d{2}", text):
        return text[:10]
    # Sometimes «19 ore fa» comes with a label stuck in front of it.
    ago = re.search(r"\d+\s*[a-zàèéìòù]+\s+(?:fa|ago)\b", text, re.IGNORECASE)
    return ago.group(0) if ago else text[:40]


def searxng_search(
    base_url: str, query: str, n: int, timelimit: str | None, news: bool, language: str
) -> list[dict[str, Any]]:
    """Asks a SearXNG server of the person's own for results.

    Args:
        base_url: Address of the server, with no trailing slash (the app has already checked it).
        query: Cleaned words to search for.
        n: How many results to keep.
        timelimit: "d", "w", "m" or "y", or None.
        news: True to search the news category.
        language: "it" or "en".

    Returns:
        Results in the same shape ddgs gives ("title", "href", "body", maybe "date" and "source"),
        or an empty list if the server does not answer, so the caller can try DuckDuckGo.
    """
    import urllib.parse
    import urllib.request

    params = {"q": query, "format": "json", "language": language, "safesearch": "1"}
    if news:
        params["categories"] = "news"
    ranges = {"d": "day", "w": "week", "m": "month", "y": "year"}
    if timelimit in ranges:
        params["time_range"] = ranges[timelimit]
    request = urllib.request.Request(
        f"{base_url}/search?{urllib.parse.urlencode(params)}", headers={"Accept": "application/json"}
    )
    try:
        with urllib.request.urlopen(request, timeout=15) as response:
            data = json.loads(response.read(2_000_000).decode("utf-8", "replace"))
    # A server that is off or has JSON switched off must not stop the search: DuckDuckGo takes over.
    except Exception:  # noqa: BLE001
        return []
    found = data.get("results") if isinstance(data, dict) else None
    if not isinstance(found, list):
        return []
    return [
        {
            "title": r.get("title"),
            "href": r.get("url"),
            "body": r.get("content"),
            "date": r.get("publishedDate"),
            "source": r.get("engine"),
        }
        for r in found[:n]
        if isinstance(r, dict) and r.get("url")
    ]


def web_search(
    query: str,
    max_results: int = 5,
    timelimit: str | None = None,
    news: bool = False,
    language: str = "it",
    searxng: str = "",
) -> dict[str, Any]:
    """Searches the web or the news with DuckDuckGo (ddgs).

    Args:
        query: Words to search for.
        max_results: How many results, from 1 to MAX_RESULTS_CAP.
        timelimit: "d", "w", "m" or "y" for the last day, week, month or year; None for any time.
        news: True to search the news first.
        language: "it" searches Italy first; anything else searches worldwide.
        searxng: Address of the person's SearXNG server; "" to use DuckDuckGo only.

    Returns:
        {"query", "results"}, each result with "title", "url", "snippet" and, if known, "date" and
        "source". With no results there is also "nota", which tells the model what to try.
    """
    n = max(1, min(int(max_results or 5), MAX_RESULTS_CAP))
    query = clean_query(query)
    if not query:
        return {"query": "", "results": [], "nota": "Query vuota."}

    base: dict[str, Any] = {
        "query": query,
        "region": "it-it" if language == "it" else "wt-wt",
        "max_results": n,
        "safesearch": "moderate",
    }
    if timelimit in {"d", "w", "m", "y"}:
        base["timelimit"] = timelimit

    # First attempt in the region of Fioca's language. If it is empty, try again worldwide and with no time
    # filter, as the app asks.
    attempts = [base]
    fallback = {k: v for k, v in base.items() if k != "timelimit"}
    fallback["region"] = "wt-wt"
    attempts.append(fallback)

    results: list[dict[str, Any]] = []
    last_error = ""
    if searxng:
        results = searxng_search(searxng, query, n, timelimit, news, language)
    # Every news result has a date. If there is nothing there, search the web.
    if not results:
        # Only here: with a SearXNG server that answers, the ddgs library is not needed.
        from ddgs import DDGS
    for engine in () if results else ("news", "text") if news else ("text",):
        for index, attempt in enumerate(attempts):
            try:
                results = list(getattr(DDGS(), engine)(**attempt) or [])
            # ddgs raises DDGSException when a backend finds nothing.
            except Exception as exc:
                last_error = f"{type(exc).__name__}: {exc}"
                results = []
            if results:
                break
            # A short pause before the second attempt, not to hit the engine twice in a row.
            if index == 0:
                time.sleep(0.6)
        if results:
            break

    cleaned = []
    for r in results[:n]:
        entry = {
            "title": r.get("title") or "",
            "url": r.get("href") or r.get("url") or "",
            "snippet": (r.get("body") or r.get("content") or "")[:MAX_SNIPPET_CHARS],
        }
        if article_date(r.get("date")):
            entry["date"] = article_date(r.get("date"))
        if r.get("source"):
            entry["source"] = str(r["source"])[:60]
        cleaned.append(entry)
    if not cleaned:
        return {
            "query": query,
            "results": [],
            "nota": f"Nessun risultato ({last_error or 'vuoto'}). Prova una query più corta, senza anni.",
        }
    return {"query": query, "results": cleaned}


def _is_internal(ip: str) -> bool:
    """Whether an IP address must not be reached: home network, this computer and other special ranges.

    Args:
        ip: IPv4 or IPv6 address, possibly with a zone ("%en0").

    Returns:
        True if it is not a public address. Also True if it cannot be read: when in doubt, refuse.
    """
    try:
        address = ipaddress.ip_address(ip.split("%", 1)[0])
    except ValueError:
        return True
    # An IPv4 address written as IPv6 is judged as the IPv4 it stands for.
    mapped = getattr(address, "ipv4_mapped", None)
    if mapped is not None:
        address = mapped
    # ! is_global also excludes 100.64.0.0/10, the Tailscale addresses.
    return (
        not address.is_global
        or address.is_multicast
        or address.is_reserved
        or address.is_unspecified
    )


def public_page_error(url: str) -> str | None:
    """Checks that a URL is an http or https page on a public host.

    ! The model chooses the URL, and a web page can suggest it: this is what keeps it away from the
    computer and the home network.

    Args:
        url: Address to check.

    Returns:
        None if it can be read, otherwise the error, in Italian.

    Example:
        public_page_error("http://192.168.1.1")  # "Si leggono solo pagine pubbliche, ..."
    """
    try:
        parts = urlparse((url or "").strip())
    except ValueError:
        return "URL non valido. Serve un indirizzo http o https."
    if parts.scheme not in {"http", "https"} or not parts.hostname:
        return "URL non valido. Serve un indirizzo http o https."
    if parts.username or parts.password:
        return "URL non valido. Serve un indirizzo http o https."
    host = parts.hostname.strip("[]").lower().rstrip(".")
    if (
        not host
        or host in {"localhost", "metadata.google.internal", "metadata.internal"}
        or host.endswith(".local")
        or host.endswith(".internal")
        or host.endswith(".localhost")
    ):
        return "Si leggono solo pagine pubbliche, non indirizzi della rete di casa."
    try:
        literal = ipaddress.ip_address(host)
    except ValueError:
        literal = None
    if literal is not None:
        if _is_internal(str(literal)):
            return "Si leggono solo pagine pubbliche, non indirizzi della rete di casa."
        return None
    # A host made only of digits is an IP address written in disguise.
    if re.fullmatch(r"\d+", host):
        return "URL non valido. Serve un indirizzo http o https."
    # The name is resolved to check where it really points.
    previous = socket.getdefaulttimeout()
    socket.setdefaulttimeout(4)
    try:
        found = socket.getaddrinfo(host, parts.port or (443 if parts.scheme == "https" else 80), type=socket.SOCK_STREAM)
    except socket.gaierror:
        return "Questo indirizzo non si risolve."
    finally:
        socket.setdefaulttimeout(previous)
    if not found:
        return "Questo indirizzo non si risolve."
    for row in found:
        if _is_internal(str(row[4][0])):
            return "Si leggono solo pagine pubbliche, non indirizzi della rete di casa."
    return None


def _client():
    """HTTP client that looks like a browser.

    Returns:
        A primp client that does not follow redirects.
    """
    import primp

    # ! Redirects are followed by download(), one at a time, to check each again.
    return primp.Client(impersonate="random", impersonate_os="random", follow_redirects=False, timeout=10)


def download(url: str, client: Any) -> tuple[str, Any]:
    """Downloads a page, following redirects by hand.

    ! A public site must not lead to the computer or the router: every step is checked.

    Args:
        url: Address to read.
        client: Object with a get(url) method, such as the primp client.

    Returns:
        The final address and the response.

    Raises:
        ValueError: With a message in Italian, if the page cannot be read.
    """
    for _ in range(MAX_REDIRECTS + 1):
        refusal = public_page_error(url)
        if refusal:
            raise ValueError(refusal)
        response = client.get(url)
        if response.status_code in {301, 302, 303, 307, 308}:
            location = response.headers.get("location")
            if not location:
                raise ValueError("La pagina rimanda altrove senza dire dove.")
            url = urljoin(url, location)
            continue
        if response.status_code != 200:
            raise ValueError(f"La pagina ha risposto {response.status_code}.")
        return url, response
    raise ValueError("Troppi reindirizzamenti.")


_WORD = re.compile(r"[^\W_]{3,}", re.UNICODE)


def _words(text: str) -> set[str]:
    """The words of a text worth matching: lower case, without accents, three letters or more."""
    folded = unicodedata.normalize("NFD", text.lower())
    return set(_WORD.findall("".join(ch for ch in folded if not unicodedata.combining(ch))))


def focused_text(text: str, focus: str, limit: int) -> tuple[str, bool]:
    """Keeps the start of a long page and then the paragraphs that talk about what is looked for.

    A small model reads a page cut at its start and misses the answer further down: here the
    paragraphs with the most words of the question come back, in their order, with [...] between gaps.

    Args:
        text: The page as Markdown.
        focus: What the page is read for (a question or a few words).
        limit: Characters to give back at most.

    Returns:
        The text and whether it was chosen by the focus (False: simply cut at the start).
    """
    wanted = _words(focus)
    if len(text) <= limit or not wanted:
        return text[:limit], False
    paragraphs = [part for part in re.split(r"\n\s*\n", text) if part.strip()]
    head_budget = limit // 6
    chosen: set[int] = set()
    used = 0
    for index, part in enumerate(paragraphs):
        if used + len(part) > head_budget:
            break
        chosen.add(index)
        used += len(part) + 2
    scored = sorted(
        ((len(wanted & _words(part)), index) for index, part in enumerate(paragraphs) if index not in chosen),
        key=lambda item: (-item[0], item[1]),
    )
    for score, index in scored:
        if score == 0:
            break
        part = paragraphs[index]
        if used + len(part) > limit:
            continue
        chosen.add(index)
        used += len(part) + 7
    if not chosen:
        return text[:limit], False
    pieces: list[str] = []
    last = -1
    for index in sorted(chosen):
        if last >= 0 and index != last + 1:
            pieces.append("[...]")
        pieces.append(paragraphs[index])
        last = index
    if last < len(paragraphs) - 1:
        pieces.append("[...]")
    return "\n\n".join(pieces)[:limit], True


def fetch_page(url: str, client: Any = None, max_chars: int = MAX_PAGE_CHARS, focus: str = "") -> dict[str, Any]:
    """Reads a page as Markdown.

    Args:
        url: Address to read.
        client: Client to use; None creates one. Tests pass a fake one.
        max_chars: Characters of text to keep, from 500 to MAX_PAGE_CHARS.
        focus: What the page is read for; a long page then keeps the parts about it.

    Returns:
        {"url", "title", "content", "truncated"}, or {"error"}.
    """
    url = (url or "").strip()
    limit = max(500, min(int(max_chars or MAX_PAGE_CHARS), MAX_PAGE_CHARS))
    try:
        final_url, response = download(url, client or _client())
    except ValueError as exc:
        return {"error": str(exc)}
    text = str(response.text_markdown or "")
    content, focused = focused_text(text, focus, limit)
    title = re.search(r"<title[^>]*>(.*?)</title>", str(response.text or "")[:20000], re.IGNORECASE | re.DOTALL)
    return {
        "url": final_url,
        "title": " ".join(html.unescape(title.group(1)).split())[:200] if title else "",
        "content": content,
        "truncated": len(text) > limit,
        **({"parti_scelte": True} if focused else {}),
    }


def run(request: dict[str, Any]) -> dict[str, Any]:
    """Runs one command of the request.

    Args:
        request: Object with "cmd" and its fields.

    Returns:
        The result of the command, or {"error"}.
    """
    cmd = request.get("cmd")
    language = "en" if request.get("lingua") == "en" else "it"
    if cmd == "web_search":
        return web_search(
            query=str(request.get("query") or ""),
            max_results=int(request.get("max_results") or 5),
            timelimit=request.get("timelimit"),
            news=request.get("notizie") is True,
            language=language,
            searxng=str(request.get("searxng") or ""),
        )
    if cmd == "fetch_page":
        result = fetch_page(
            str(request.get("url") or ""),
            max_chars=request.get("max_caratteri"),
            focus=str(request.get("cerca") or "")[:300],
        )
        if "error" in result:
            result["error"] = in_language(result["error"], language)
        return result
    return {"error": f"Comando sconosciuto: {cmd}"}


def main() -> int:
    """Reads one request from stdin and writes the answer to stdout.

    Returns:
        Exit code: 1 if the request is not a JSON object, otherwise 0, also when the command fails.
    """
    raw = sys.stdin.read()
    try:
        request = json.loads(raw or "{}")
    except json.JSONDecodeError as exc:
        sys.stdout.write(json.dumps({"error": f"JSON non valido: {exc}"}, ensure_ascii=False))
        return 1
    if not isinstance(request, dict):
        sys.stdout.write(json.dumps({"error": "La richiesta deve essere un oggetto JSON."}, ensure_ascii=False))
        return 1
    try:
        result = run(request)
    # The error goes back to the model: it must not crash the app.
    except Exception as exc:  # noqa: BLE001
        result = {"error": f"{type(exc).__name__}: {exc}"}
    sys.stdout.write(json.dumps(result, ensure_ascii=False))
    return 0


if __name__ == "__main__":
    sys.exit(main())
