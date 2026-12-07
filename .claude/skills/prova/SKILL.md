---
name: prova
description: Avvia una copia di Lume con chat finte e la controlla a misura di Mac e di telefono. Da usare per provare, vedere o fotografare un cambiamento senza toccare le chat vere.
---

# Provare Lume

## Avvio

```bash
npm run prova
```

Costruisce, crea una cartella temporanea con due chat inventate e apre una seconda copia di Lume accanto a quella installata. Resta in esecuzione: avviala in sottofondo e leggi nell'uscita la cartella dati e l'indirizzo.

Opzioni, dopo `--`: `--porta 8796`, `--dati <cartella>` (per ritrovare le stesse chat), `--senza-build`, `--debug 9335` (la finestra si può pilotare con il Chrome DevTools Protocol), `--senza-modello` (non può svegliare Ollama).

Non usare `LUME_PORTA=8787` e non puntare `--dati` su `~/Library/Application Support/Lume`.

## Il modello è quello vero

Di partenza usa `--senza-modello`: il modello scalda il computer e si accende solo se chi usa Lume ha detto di sì. Senza quell'opzione la copia di prova parla con lo stesso Ollama dell'app. Non cambiare modello né contesto (`num_ctx`) durante le prove: Ollama ricaricherebbe circa 16 GB. Se Ollama è spento, l'interfaccia si prova lo stesso e le risposte no.

## Cosa guardare

- **Mac:** la finestra aperta dallo script.
- **Telefono:** `http://127.0.0.1:8795` in un browser largo circa 390 px. È la stessa pagina che usa il telefono.
- Quello che hai cambiato, e intorno: chat nuova, una chat vecchia, storico, Impostazioni.
- Se hai toccato le risposte: scrivi un messaggio dalla finestra e seguilo anche dal browser.
- Errori in console, e testi tagliati o sovrapposti a larghezza di telefono.
- Se hai toccato animazioni: la prima apertura, il passaggio da una chat all'altra, «riduci movimento».

Il microfono, la rete locale e l'installazione sulla schermata Home non si provano così: servono un telefono vero, e vanno dichiarati come non provati.

## Chiusura

Ferma il processo che hai avviato (non chiudere l'app installata). La cartella temporanea si può lasciare.
