---
name: rilascio
description: Prepara e pubblica una versione nuova di Fioca (numero, controlli, installer per Mac e Windows, tag, release su GitHub, pagina web). Da usare quando si chiede di fare un rilascio, pubblicare o aggiornare la versione.
---

# Rilasciare Fioca

L'app installata cerca aggiornamenti nell'ultima **release** di GitHub. Senza release non trova niente, anche se il codice è già su `main`.

Quando si fa lo dice «Release» in `AGENTS.md`: a fine chat, se c'è qualcosa che si nota, tutti i passi senza chiedere. Fuori da quel caso, prima del tag (passo 6) e della pagina (passo 7) serve un sì.

## 1. Partire puliti

- Ramo `main`, `git status` pulito, `git pull --ff-only`.
- `gh run list --workflow controlli.yml --limit 3`: nessun giro finito deve essere rosso. Uno ancora in coda non ferma, se `npm run controlla` passa qui.
- `gh release list --limit 3`: qual è l'ultima versione pubblicata.

## 2. Numero di versione

Si sceglie e si dice: terza cifra per le correzioni, seconda per le novità che si notano.

```bash
npm version X.Y.Z --no-git-tag-version
```

## 3. Registro dei cambiamenti

In `CHANGELOG.md` il titolo «Non ancora uscito» diventa `X.Y.Z — AAAA-MM-GG`; se non c'è, la sezione va in cima (o è già lì). Controlla con `git log` dall'ultima versione che non manchi niente di visibile, scritto per chi usa l'app.

Se la versione ha qualcosa da mostrare, la schermata delle novità si aggiorna: le righe in `src/shared/lingue/it/news.ts` e `en/news.ts` (3 o 4, semplici) e `NEWS_EDITION` in `src/shared/whatsNew.ts`. Per le sole correzioni non si tocca niente, così non ricompare.

## 4. Controlli e prova sul Mac

```bash
npm run controlla
```

```bash
npm run dist
```

Deve esistere `release/Fioca-X.Y.Z-arm64.dmg`. Fioca è AGPL-3.0: licenza e condizioni devono viaggiare con l'app.

```bash
ls release/mac-arm64/Fioca.app/Contents/Resources/LICENZA.txt release/mac-arm64/Fioca.app/Contents/Resources/NOTICE.txt
```

Se è entrata una libreria nuova, controlla che la sua licenza sia permissiva e che `NOTICE` dica ancora il vero. Il codice della versione pubblicata deve stare su GitHub, con il suo tag.

Poi `npm run installa` e apri l'app: parte e mostra le chat. Non si scrive nessun messaggio: sono le chat vere e il modello resta spento. Se chi usa Fioca ha detto che vuole aggiornarla dal suo tasto, **non** installare: dopo la release, nell'app, menu **Fioca › Cerca aggiornamenti…** › **Installa e riapri**.

## 5. Commit

Messaggio: «Bumps Fioca to version X.Y.Z.» Poi `git push`.

## 6. Installer e release

Prima del tag si prepara la bozza con il dmg costruito qui, dal commit già mandato:

```bash
npm run draft
```

**Mandare il tag vuol dire pubblicare.** GitHub costruisce il dmg e l'exe, li aggiunge alla bozza e, quando ci sono tutti e due, la pubblica da sé (`.github/workflows/pubblica.yml`) con la sezione del CHANGELOG come note. Nessuno deve restare ad aspettare.

Scrivi numero e note prima del tag, e nel resoconto di' che l'exe non è stato provato: dal Mac non si può e non c'è un secondo momento.

```bash
git tag vX.Y.Z
```

```bash
git push origin vX.Y.Z
```

Per vedere com'è andata, senza stare ad aspettare:

```bash
gh run list --workflow installer.yml --limit 1
```

```bash
gh release view vX.Y.Z --json isDraft,assets --jq '.isDraft, .assets[].name'
```

Le macchine macOS di GitHub a volte restano in coda a lungo: non si aspetta, si scrive nel passaggio di controllare. «Latest» va solo alla versione più alta.

Se resta in bozza, guarda il registro di «Pubblica la release».

Se GitHub non trova un Mac («The job was not acquired by Runner»), non c'è niente da fare: esce con il dmg della bozza e l'exe di GitHub. Se invece manca l'exe, la release resta in bozza e si rilancia solo la parte mancante:

```bash
gh run rerun <numero> --failed
```

L'aggiornamento automatico vuole: release non in bozza né «pre-release», tag `vX.Y.Z`, un file che finisce in `.dmg` e contiene `arm64`, e uno che finisce in `.exe`. Verifica:

```bash
gh api repos/brunelloalessio-dev/local-llm-ui/releases/latest --jq '.tag_name, .assets[].name'
```

## 7. Pagina web

`git push` non pubblica la pagina di https://lume-lemon-eight.vercel.app.

Si pubblica **da una copia pulita del commit**, mai dalla cartella di lavoro: Vercel caricherebbe anche i file che git non vede (appunti, piani). Servono una cartella temporanea vuota con il nome del progetto e, dentro, `.vercel/project.json`:

```bash
git archive vX.Y.Z | tar -x -C <copia>
```

```bash
mkdir <copia>/.vercel && cp .vercel/project.json <copia>/.vercel/
```

```bash
node "$(ls -dt ~/.npm/_npx/*/node_modules/vercel | head -1)/dist/vc.js" deploy --prod --yes --cwd <copia>
```

Così si usa la versione già presente: `npx vercel` ne scaricherebbe una nuova. Se non c'è, scaricarla si chiede.

Prima di pubblicarla:

- la pagina nuova deve funzionare anche con un computer non ancora aggiornato, o va detto;
- se sono cambiati i file che il telefono tiene in memoria, cambia `CACHE` in `src/renderer/public/sw.js`.

## Alla fine

Di' cosa è stato pubblicato e dove, e cosa no. Gli installer non sono firmati da Apple né da Microsoft: al primo avvio serve il passaggio scritto in `docs/installazione.md`.
