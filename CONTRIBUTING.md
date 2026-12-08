# Contribuire a Fioca

*[English below](#contributing-to-fioca).*

Fioca è un progetto personale. Prima di un lavoro grosso, [apri una segnalazione](https://github.com/brunelloalessio-dev/local-llm-ui/issues) per parlarne: non è detto che entri. Non incollare chat o dati personali: la pagina è pubblica.

Codice e commenti nuovi si scrivono in inglese (quelli di prima sono ancora in italiano), i testi dell'interfaccia in italiano e inglese, i messaggi di commit in inglese. Prima di ogni commit e push lancia `npm run formatta` (Prettier). Prima di mandare una modifica, `npm run controlla` deve passare: controlla anche che il codice sia formattato e che i file stiano entro 450 righe, commenti esclusi, con un componente per file. Sopra funzioni e componenti va un commento che dice cosa fanno, cosa prendono e cosa restituiscono. Il resto è in [docs/sviluppo.md](docs/sviluppo.md) e [AGENTS.md](AGENTS.md).

Su `main` scrive solo il titolare. Una modifica si fa in un ramo (nel tuo fork) e si propone con una pull request: decide lui se entra.

## Accordo per chi contribuisce (versione 1)

Fioca esce con licenza [AGPL-3.0](LICENSE) e le condizioni di [NOTICE](NOTICE). Il titolare, Alessio Brunello, vuole poterla offrire anche con altre licenze: per questo, su ogni contributo, gli serve il permesso scritto di chi l'ha fatto.

Un contributo è qualunque cosa proponi perché entri nel progetto: codice, testi, traduzioni, immagini. Proponendolo, accetti che:

1. **Resta tuo.** I diritti d'autore non passano di mano: dai dei permessi.
2. **Esce come il resto di Fioca**, con licenza AGPL-3.0 (solo la versione 3) e le condizioni aggiuntive di NOTICE, che autorizzi ad applicare anche al tuo contributo.
3. **Il titolare può usarlo anche con altre licenze.** Concedi ad Alessio Brunello, e a chi gli succederà nel progetto, una licenza non esclusiva, valida in tutto il mondo, gratuita, irrevocabile, trasferibile e per tutta la durata dei diritti: usare, copiare, modificare, tradurre, pubblicare, distribuire e vendere il contributo, e concederlo ad altri con qualunque licenza, **compresa una chiusa** e a pagamento.
4. **Brevetti.** Concedi a lui, e a chi riceve Fioca, il permesso gratuito di usare i tuoi eventuali brevetti che il contributo toccherebbe.
5. **È tuo.** L'hai fatto tu e hai il diritto di dare questi permessi. Se è nato nel lavoro o nello studio, hai il consenso di chi potrebbe vantare diritti. Hai almeno 18 anni.
6. **Le cose di altri le dichiari**, con la provenienza e la licenza. Si accettano solo licenze permissive (come MIT, BSD, ISC, Apache-2.0): niente codice GPL, AGPL o simili, che impedirebbe il punto 3. Se hai usato strumenti di intelligenza artificiale, dillo e controlla quello che hanno scritto.
7. **Senza compenso e senza garanzie.** Il contributo è offerto così com'è e il titolare non è obbligato a usarlo.

Restano fermi i diritti che per legge non si possono cedere. Vale la legge italiana. Se le due lingue dicono cose diverse, fa fede l'inglese.

### Come si accetta

Scrivi nella descrizione della pull request questa riga, con il tuo nome e cognome:

```
Accetto l'accordo per chi contribuisce (CONTRIBUTING.md, versione 1). Nome Cognome
```

Se nella pull request ci sono commit di più persone, ognuna scrive la riga in un commento dal proprio account. Senza la riga il contributo non entra.

---

# Contributing to Fioca

Fioca is a personal project. Before starting anything large, [open an issue](https://github.com/brunelloalessio-dev/local-llm-ui/issues): it may not be merged. Do not paste chats or personal data: the page is public.

New code and comments are written in English (older ones are still in Italian), interface texts in Italian and English, commit messages in English. Run `npm run formatta` (Prettier) before every commit and push. `npm run controlla` must pass: it also checks that the code is formatted and that files stay within 450 lines, comments not counted, with one component per file. Functions and components carry a comment saying what they do, what they take and what they return. See [docs/sviluppo.md](docs/sviluppo.md) and [AGENTS.md](AGENTS.md).

Only the owner writes to `main`. Make your change on a branch (in your fork) and open a pull request: the owner decides whether it is merged.

## Contributor agreement (version 1)

Fioca is released under the [AGPL-3.0](LICENSE) with the additional terms in [NOTICE](NOTICE). The owner, Alessio Brunello, wants to be able to offer it under other licenses too, so he needs written permission from the author of every contribution.

A contribution is anything you submit for inclusion in the project: code, text, translations, images. By submitting it, you agree that:

1. **You keep your copyright.** You grant permissions; you do not transfer ownership.
2. **It is released like the rest of Fioca**, under AGPL-3.0-only with the additional terms in NOTICE, and you authorize those terms to apply to your contribution.
3. **The owner may also use it under other licenses.** You grant Alessio Brunello, and his successors in the project, a non-exclusive, worldwide, royalty-free, irrevocable, transferable license, for the full term of the rights, to use, reproduce, modify, translate, publish, distribute and sell your contribution, and to sublicense and relicense it under any terms, **including proprietary** and paid ones.
4. **Patents.** You grant him, and everyone who receives Fioca, a royalty-free license under any patents of yours that your contribution would otherwise infringe.
5. **It is yours.** You made it and have the right to grant these permissions. If it was made as part of a job or studies, you have the consent of anyone who could claim rights in it. You are at least 18.
6. **You declare other people's material**, with its source and license. Only permissive licenses are accepted (such as MIT, BSD, ISC, Apache-2.0): no GPL, AGPL or similar code, which would defeat point 3. If you used AI tools, say so and check what they wrote.
7. **No payment, no warranty.** The contribution is provided "as is", and the owner is not obliged to use it.

Rights that cannot be waived by law are not affected. Italian law applies. If the two languages differ, the English text prevails.

### How to accept

Add this line to the description of your pull request, with your full name:

```
I accept the contributor agreement (CONTRIBUTING.md, version 1). Full Name
```

If the pull request holds commits by several people, each one posts the line in a comment from their own account. Without it the contribution is not merged.
