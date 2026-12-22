---
name: concorrenti
description: Come rifare il confronto di Fioca con le altre app per chattare con modelli locali (Open WebUI, LM Studio, Jan, Msty…) dal browser integrato, senza account né download. Da usare quando si chiede cosa fanno gli altri o si aggiorna `piano/analisi/concorrenti.md`.
---

# Confronto con i concorrenti

Si fa dal **browser integrato**, senza account, download, moduli; i banner dei cookie si lasciano stare. Il documento è `piano/analisi/concorrenti.md` (privato): lo si aggiorna, non lo si riscrive.

## 1. Fonti che funzionano

- Le **release su GitHub** e i changelog ufficiali di ogni programma.
- Le **issue aperte più votate**: `…/issues?q=is:issue state:open sort:reactions-+1-desc`, come voce degli utenti.
- Reddit **non si apre** dal browser integrato: non ci si perde tempo, e il documento lo dice.
- Programmi senza elenco pubblico (Msty usa Discord) si segnano così, senza inventare.

## 2. Come si legge

`get_page_text`, oppure un `javascript_exec` che prende solo le prime release: pagine intere non servono. Per ogni programma: versione e data, cosa fa che Fioca non fa, cosa fa peggio, cosa chiedono gli utenti.

## 3. «Fioca ha già?»

Solo dopo un `grep` nel codice, con il file indicato e la data. Mai a memoria: il piano può essere indietro.

## 4. Come si scrive

- Parole proprie, **niente frasi copiate**; una riga per programma con data e link.
- Le idee che ne escono vanno in `piano/proposte.md`, non nel confronto.
- Formato: come l'ultima versione di `piano/analisi/concorrenti.md` (tabella per programma, poi le cose più chieste).
