---
name: fine-chat
description: Chiude una chat di lavoro su Fioca (controlli, commit, push, release se serve, piano, prompt per la chat dopo). Da usare quando il lavoro chiesto è finito, anche se nessuno lo ricorda.
---

# Chiudere una chat

Le regole stanno in `AGENTS.md`; qui c'è l'ordine. Commit, push e release di fine chat non si richiedono.

## 1. Controlli

- `npm run formatta`, poi `npm run controlla`.
- Se è cambiato `src/`: `npm run e2e`, di nuovo `npm run controlla` e, in parallelo, il `critic` una volta.
- Una riga nel `CHANGELOG.md` se il cambiamento si nota; testi e guide in italiano e inglese.

## 2. Commit e push

- Commit in inglese (vedi «Come si scrive qui»), poi `git push`. I controlli su GitHub non si aspettano.
- Togliere rami e worktree finiti.

## 3. Release

Si applica «Release» di `AGENTS.md`. Se serve, skill `rilascio`.

## 4. Piano

Solo se c'è `piano/.git` (altrimenti si salta e lo si dice).

- Spunta nel file del passo, stato in `00-indice.md`, tre righe in `diario.md`.
- Quello che resta, e quello che non si è provato, va scritto: non si propongono attività a parte.
- `passaggio.md` riscritto: dove siamo, cosa controllare all'inizio, cosa non è provato, il prompt.
- `git -C piano add -A`, commit, push.

## 5. Il prompt per la chat dopo

Il prompt è sempre lo stesso, una riga, valido per Claude Code e Grok Build; non si riscrive:

```text
Continua Fioca: segui «Inizio chat» in AGENTS.md.
```

Se Alessio chiede il formato lungo, si scrive in fondo a `passaggio.md`, corto quanto serve e senza ricopiare ciò che il file dice già.

Quello che cambia sta in `piano/passaggio.md`, che si riscrive con queste sezioni, brevi:

- **Dove siamo** (ultima versione, cosa è uscito);
- **Da controllare all'inizio** (installer, stato dei rami);
- **Il prossimo pezzo** e cosa serve (grafica, telefono, modello vero);
- **In sospeso**: prove non fatte e decisioni aperte, una riga l'una, con cosa vuol dire «riuscita». Le propone `Inizio chat`; non si cancellano finché non sono fatte o scartate.

La domanda su quanto lavoro fare (piccolo, medio, lungo) la fa la chat nuova, non il prompt.

## 6. Il resoconto

In italiano, breve: cosa è fatto, cosa no, release sì o no e perché, limite consumato, il prompt in un blocco di codice.
