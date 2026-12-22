# Primi passi

[Guida](../guida.md) › Primi passi. [In English](../en/guide/first-steps.md)

**In questa pagina:** [La prima volta](#la-prima-volta) · [La lingua](#la-lingua) · [Impostazioni e aspetto](#impostazioni-e-aspetto) · [Il modello](#il-modello) · [Aggiornamenti](#aggiornamenti) · [Chi l’ha fatta e la licenza](#chi-lha-fatta-e-la-licenza)

## La prima volta

Chi installa da zero trova prima **Perché Fioca** (il nome, in breve; **Perché?** apre il resto), poi due domande, una per schermata: **Quanto restano le chat?** (già segnato: per sempre) e **Chi può entrare?** (già segnato: chiunque sulla Wi-Fi). La scelta ha il pallino pieno e si sposta anche con le frecce. Si possono cambiare poi nelle Impostazioni.

Poi si apre **Prepariamo Fioca**: controlla Ollama, il modello, la ricerca web e il telefono, e ha i tasti per sistemarli ([come funziona](../installazione.md#prepariamo-fioca)). Se qualcosa non va, in cima compare **Perché non funziona?**, con solo quello: il modello, la porta, la rete di casa, il Calendario, i Promemoria o Python. Una volta chiusa non torna da sola: la riapri da **Impostazioni › Controlla che sia tutto a posto**. Scaricare e installare si può solo dal computer, non dal telefono.

**Prime prove**, in basso nello storico (la crocetta le toglie, **Impostazioni › Generali** le rimette), sono sei cose da provare: una domanda, una notizia dal web, una foto, un PDF, una cosa da ricordare, Fioca sul telefono. **Prova** scrive la richiesta nel riquadro; il segno compare quando arriva la risposta.

## La lingua

Fioca si può usare in italiano e in inglese. La lingua dei testi si sceglie in **Impostazioni › Generali**, **Lingua · Language**. Non sono solo le schermate:

- Fioca chiede al modello di rispondere nella lingua del tuo messaggio. Se una risposta arriva in un’altra lingua, chiedi la tua nel messaggio o in **Come rispondere**, nelle Impostazioni.
- Con Fioca in italiano la ricerca web chiede prima i risultati italiani e, se non trova niente, prova in tutto il mondo; in inglese cerca in tutto il mondo.
- **Leggi** usa la voce della lingua di Fioca. La dettatura ascolta nella lingua della casella, italiano o inglese.
- Il digest già pronto chiede le notizie dall'Italia e dal mondo.

## Impostazioni e aspetto

Nelle **Impostazioni** gli interruttori si salvano subito (se il salvataggio non riesce tornano com’erano e una riga lo dice); i campi di testo aspettano **Salva**.

In cima alle Impostazioni c'è **Cerca nelle impostazioni**: scrivi una parola e restano solo le voci che la contengono, da tutte le schede. Ogni scheda ha le voci divise in gruppi con un titolo.

In **Impostazioni › Generali › Aspetto di questo dispositivo** trovi **Misura del testo** (Piccola, Normale, Grande), **Tema** (Scuro, Chiaro, Carta, Contrasto alto, Come il sistema), **Movimento** (Come il sistema, oppure Meno, che spegne le animazioni) e **Carattere** (Normale, oppure Facile da leggere: lettere più semplici e più spazio tra lettere e parole, utile con la dislessia) e **Suono a risposta finita** (spento di partenza).

Si ricordano per dispositivo: il telefono può avere il testo più grande del Mac. La misura piccola sul telefono non c'è, perché Safari ingrandirebbe da solo i campi.

## Il modello

Di partenza Fioca parla con Ollama su `http://127.0.0.1:11434` e usa `gemma4:26b-a4b-it-qat` con un contesto di 16384 token. È il valore pensato per un MacBook Air M5 da 24 GB: con meno memoria scegli un [modello più piccolo](../modelli.md).

Il pallino in basso a sinistra dice se Ollama è attivo e se il modello è in memoria: **Ollama attivo**, **Modello non caricato** o **Ollama non attivo**. Se il modello non è in memoria, la prima risposta può richiedere un minuto. **Libera la memoria** lo toglie dalla memoria quando hai finito: resta installato.

In Impostazioni › Modello, **Quanto resta acceso** lo scarica da solo dopo 5 minuti di silenzio, dopo 30 (com’è già) oppure lo tiene finché non usi **Libera la memoria**. Con un modello di Ollama Cloud di memoria non si parla, perché non si carica sul computer. In cima a Impostazioni › Modello, **Memoria del modello** dice quali modelli sono in memoria e quanto occupano rispetto alla memoria del computer, con lo stesso tasto.

Si possono scegliere gli altri modelli installati in Ollama, compresi quelli di Ollama Cloud dopo `ollama signin` (la chiave resta in Ollama). Il modello scelto sotto il riquadro vale per quella chat e diventa quello delle chat nuove, automazioni comprese. Un'automazione può avere il suo modello (campo **Modello** nella scheda): per esempio il digest su uno più grosso. Cambiare modello a ogni giro costa qualche secondo e la memoria che serve.

Sotto il riquadro c'è sempre scritto dove va la chat: **Resta su questo computer** (dal telefono: **Resta sul computer di casa**) oppure **Va online:** e dove, per esempio con un modello di Ollama Cloud. Se il server è un altro computer di casa (un indirizzo come `192.168.…` o un nome che finisce in `.local`) c’è scritto **Resta nella rete di casa:** e quale.

Il numero **contesto** si può cliccare: accanto c'è una piccola candela che si accorcia man mano che il contesto si riempie (ambra oltre l'80%); un foglietto dice quanto prendono istruzioni e strumenti, quanto la chat e quanto resta, e da quando Fioca propone di riassumere. Le ricerche web escono comunque: sul telefono la riga lo ricorda quando **Web** è acceso.

### Vedere, scaricare e togliere i modelli

In Impostazioni → Modello c’è l’elenco dei modelli di Ollama su questo computer, con quanto spazio occupano e quanto ne resta sul disco: **Usa** li sceglie per le chat nuove, **Elimina** li toglie dopo una conferma (quello in uso no, e solo dal computer). Una chat fatta con un modello eliminato va rifatta con un altro.

Accanto al peso una parola dice se entra nella memoria del computer (o della scheda video, se Fioca la legge): **Entra** fino al 60%, **Al limite** fino all'80%, **Troppo grande** sopra. È solo un'indicazione: niente viene bloccato.

Per **scaricare un modello nuovo**, in fondo al menu del modello sotto il riquadro c'è **Scarica un modello…** (solo nella finestra del computer, con Ollama): si apre un elenco di modelli adatti a Fioca, prima quello consigliato per questo computer, con peso, la stessa parola su quanto entra e una riga su cosa sa fare, più un campo **Cerca su Hugging Face** (i risultati GGUF, con una stima del peso: il testo cercato esce dal computer e la finestra lo dice) e un campo per il nome di qualunque altro modello di Ollama, sotto il quale compare «circa N GB» se il nome dice la grandezza.

Sul Mac con chip Apple, un modello che Ollama ha anche per il suo motore MLX compare due volte, con «Versione MLX, più veloce su questo Mac»: la versione MLX viene prima solo se entra comodamente nella memoria, altrimenti subito dopo (su un Mac da 24 GB la `gemma4:26b-mlx`, 18 GB, è risultata più lenta della solita). **Scarica** mostra l'avanzamento (con **Ferma**); alla fine il modello è nel menu e **Usalo in questa chat** lo mette nella chat aperta.

Il modello delle chat nuove non cambia. **Prova** (solo dal computer) fa al modello dodici domande fisse e dice quante volte sceglie lo strumento giusto e quanti secondi ci mette: carica il modello in memoria, e ci vuole un paio di minuti. L'esito resta, con la data, in **Impostazioni › Dati › Come vanno i modelli**, e accanto al modello compare «provato il…».

Appena scrivi qualcosa nel riquadro, se il modello della chat non è in memoria, Fioca comincia a caricarlo: sotto il riquadro una candela piccola dice «Carico…», e la prima risposta arriva prima. Se il modello della chat non è ancora in memoria e il computer ha poca memoria libera, sopra il riquadro una riga lo dice prima che tu mandi: chiudere qualche programma aiuta.

### LM Studio, Jan e gli altri server

In Impostazioni si può passare a un server in formato OpenAI (`/v1`). Se LM Studio o Jan sono già aperti sul computer, Fioca li trova da sola e basta scegliere **Formato OpenAI** e toccare «Usa…» (con Jan, accendi prima il suo server locale e lascialo senza chiave). In tutti e due porta il contesto del modello ad almeno 16.000: [come si fa](../modelli.md#con-lm-studio-o-jan). Per LM Studio di solito è `http://127.0.0.1:1234/v1`, senza chiave.

OpenAI e OpenRouter vogliono la chiave: resta sul computer, cifrata dal sistema, e il telefono non la vede. Se l'indirizzo non è il computer, le chat escono dal computer e la scritta sotto il riquadro lo dice. Con un server OpenAI il pallino dice solo se risponde, e il ragionamento si vede solo se il server lo manda.

## Aggiornamenti

All'apertura, e da **Fioca › Cerca aggiornamenti…**, l'app installata guarda se su GitHub c'è una versione più nuova. Se c'è, chiede conferma, scarica, controlla il file e si aggiorna. Le chat non si toccano. Su Windows il menu compare premendo **Alt**.

Dopo un aggiornamento, alla prima apertura **Cosa c'è di nuovo** lo dice in poche righe, sul computer e sul telefono. Si riapre da **Impostazioni → Novità**.

Chi ha il codice aggiorna con `git pull` e `npm run installa`.

Sul telefono, dopo un aggiornamento la pagina si ricarica da sola; mentre sta rispondendo compare invece **Aggiorna Fioca**. Se non compare, chiudi Fioca dall'elenco delle app aperte e riaprila dall'icona.

## Chi l’ha fatta e la licenza

In fondo alle Impostazioni: chi ha creato Fioca, la licenza (AGPL-3.0, [in parole semplici](../../NOTICE)), e il codice sorgente.
