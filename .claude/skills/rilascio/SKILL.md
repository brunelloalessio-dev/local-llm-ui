---
name: rilascio
description: Prepara e pubblica una versione nuova di Lume (numero, controlli, dmg, tag, release su GitHub, pagina web). Da usare quando si chiede di fare un rilascio, pubblicare o aggiornare la versione.
---

# Rilasciare Lume

L'app installata cerca aggiornamenti nell'ultima **release** di GitHub. Senza release non trova niente, anche se il codice è già su `main`.

Preparare (passi 1–5) si può fare da soli. Pubblicare (passi 6–7) richiede un sì esplicito, ogni volta.

## 1. Partire puliti

- Ramo `main`, `git status` pulito, `git pull --ff-only`.
- `gh run list --limit 1`: l'ultimo giro di controlli deve essere verde.
- `gh release list --limit 3`: qual è l'ultima versione pubblicata.

## 2. Numero di versione

Chiedi quale, proponendo: terza cifra per le correzioni, seconda per le novità che si notano.

```bash
npm version X.Y.Z --no-git-tag-version
```

## 3. Registro dei cambiamenti

In `CHANGELOG.md` il titolo «Da pubblicare» diventa `X.Y.Z — AAAA-MM-GG`. Controlla con `git log` dall'ultima versione che non manchi niente di visibile, scritto per chi usa l'app.

## 4. Controlli e installer

```bash
npm run controlla
```

```bash
npm run dist
```

Deve esistere `release/Lume-X.Y.Z-arm64.dmg`. Poi `npm run installa` e apri l'app: parte, mostra le chat, risponde.

## 5. Commit

Messaggio: «Porta Lume alla versione X.Y.Z.» Poi `git push`.

## 6. Pubblicare la release (chiedi prima)

Mostra numero, note e dimensione del dmg, e aspetta il sì. Le note sono la sezione del CHANGELOG, in un file temporaneo.

```bash
gh release create vX.Y.Z release/Lume-X.Y.Z-arm64.dmg --title "Lume X.Y.Z" --notes-file <file>
```

L'aggiornamento automatico vuole: release non in bozza né «pre-release», tag `vX.Y.Z`, un file che finisce in `.dmg` e contiene `arm64`. Verifica:

```bash
gh api repos/brunelloalessio-dev/local-llm-ui/releases/latest --jq '.tag_name, .assets[].name'
```

## 7. Pagina web (chiedi prima)

`git push` non pubblica la pagina di https://lume-lemon-eight.vercel.app.

```bash
npx vercel deploy --prod
```

Prima di pubblicarla:

- la pagina nuova deve funzionare anche con un Mac non ancora aggiornato, o va detto;
- se sono cambiati i file che il telefono tiene in memoria, cambia `CACHE` in `src/renderer/public/sw.js`.

## Alla fine

Di' cosa è stato pubblicato e dove, e cosa no. Il dmg non è firmato: al primo avvio su un altro Mac serve tasto destro › Apri.
