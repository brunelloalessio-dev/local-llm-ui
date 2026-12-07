---
name: rilascio
description: Prepara e pubblica una versione nuova di Lume (numero, controlli, installer per Mac e Windows, tag, release su GitHub, pagina web). Da usare quando si chiede di fare un rilascio, pubblicare o aggiornare la versione.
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

In `CHANGELOG.md` il titolo «Non ancora uscito» diventa `X.Y.Z — AAAA-MM-GG`; se non c'è, la sezione va in cima (o è già lì). Controlla con `git log` dall'ultima versione che non manchi niente di visibile, scritto per chi usa l'app.

## 4. Controlli e prova sul Mac

```bash
npm run controlla
```

```bash
npm run dist
```

Deve esistere `release/Lume-X.Y.Z-arm64.dmg`. Lume è AGPL-3.0: licenza e condizioni devono viaggiare con l'app.

```bash
ls release/mac-arm64/Lume.app/Contents/Resources/LICENZA.txt release/mac-arm64/Lume.app/Contents/Resources/NOTICE.txt
```

Se è entrata una libreria nuova, controlla che la sua licenza sia permissiva e che `NOTICE` dica ancora il vero. Il codice della versione pubblicata deve stare su GitHub, con il suo tag.

Poi `npm run installa` e apri l'app: parte, mostra le chat, risponde.

## 5. Commit

Messaggio: «Porta Lume alla versione X.Y.Z.» Poi `git push`.

## 6. Installer e release (chiedi prima)

Il tag fa costruire a GitHub il dmg e l'exe e li mette in una release **in bozza**, che nessuno vede ancora. Chiedi il sì prima di mandare il tag.

```bash
git tag vX.Y.Z
```

```bash
git push origin vX.Y.Z
```

Aspetta il giro «Installer» (`gh run list --workflow installer.yml --limit 1`), poi controlla che nella bozza ci siano i due file:

```bash
gh release view vX.Y.Z --json isDraft,assets --jq '.isDraft, .assets[].name'
```

L'exe non si può provare dal Mac: va detto, e meglio provarlo su un PC prima di pubblicare.

Mostra numero, note e file, e aspetta un secondo sì. Le note sono la sezione del CHANGELOG, in un file temporaneo.

```bash
gh release edit vX.Y.Z --draft=false --latest --notes-file <file>
```

L'aggiornamento automatico vuole: release non in bozza né «pre-release», tag `vX.Y.Z`, un file che finisce in `.dmg` e contiene `arm64`, e uno che finisce in `.exe`. Verifica:

```bash
gh api repos/brunelloalessio-dev/local-llm-ui/releases/latest --jq '.tag_name, .assets[].name'
```

## 7. Pagina web (chiedi prima)

`git push` non pubblica la pagina di https://lume-lemon-eight.vercel.app.

Si pubblica **da una copia pulita del commit**, mai dalla cartella di lavoro: Vercel caricherebbe anche i file che git non vede (appunti, piani). Servono una cartella temporanea vuota con il nome del progetto e, dentro, `.vercel/project.json`:

```bash
git archive vX.Y.Z | tar -x -C <copia>
```

```bash
mkdir <copia>/.vercel && cp .vercel/project.json <copia>/.vercel/
```

```bash
npx vercel deploy --prod --cwd <copia>
```

Prima di pubblicarla:

- la pagina nuova deve funzionare anche con un computer non ancora aggiornato, o va detto;
- se sono cambiati i file che il telefono tiene in memoria, cambia `CACHE` in `src/renderer/public/sw.js`.

## Alla fine

Di' cosa è stato pubblicato e dove, e cosa no. Gli installer non sono firmati da Apple né da Microsoft: al primo avvio serve il passaggio scritto in `docs/installazione.md`.
