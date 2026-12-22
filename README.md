# Fioca

**Il tuo assistente AI che gira sul tuo computer, e lo usi anche dal telefono.** In italiano, senza abbonamenti e senza account.

[![Ultima versione](https://img.shields.io/github/v/release/brunelloalessio-dev/local-llm-ui?label=versione&color=e7a33a)](https://github.com/brunelloalessio-dev/local-llm-ui/releases/latest)
[![Mac e Windows](https://img.shields.io/badge/Mac%20e%20Windows-555)](#che-computer-serve)
[![licenza AGPL-3.0](https://img.shields.io/badge/licenza-AGPL--3.0-555)](LICENSE)

[English](README.en.md)

<p align="center">
  <img src="docs/immagini/fioca-computer.png" alt="Fioca sul computer: lo storico delle chat a sinistra, la candela di una chat nuova al centro" width="72%">
  <img src="docs/immagini/fioca-telefono.png" alt="Fioca sul telefono, con il tema chiaro e una chat aperta" width="21%">
</p>

Il modello sta sul tuo computer, lo fa girare [Ollama](https://ollama.com) (gratis). Fioca è la finestra con cui ci parli: dal computer, e dal telefono quando sei sulla stessa Wi-Fi.

## Perché «Fioca»

> *Una luce fioca è meglio del buio.* (*A dim light beats the dark.*)

In italiano *fioca* vuol dire **debole** (in inglese *faint* o *dim*): la luce di una candela lontana, o una voce che si sente appena. È un nome onesto: un modello che gira sul tuo computer è più debole dei grandi modelli online, e non finge il contrario. Ma è sempre lì: non costa niente, non ha limiti, non si spegne se cade la rete.

Un giorno, se i modelli locali cresceranno abbastanza, potrà chiamarsi *Ardente*. Per ora resta accesa.

## Dal telefono

Prima si installa sul computer ([per partire](#per-partire)). Poi, con Fioca aperta sul computer e il telefono sulla stessa Wi-Fi:

- **iPhone:** in Safari apri `http://lume.local:8787`, poi **Condividi › Aggiungi a Home**.
- **Android:** in Chrome apri [lume-lemon-eight.vercel.app](https://lume-lemon-eight.vercel.app), premi **Installa l'app** e consenti la rete locale.

Gli stessi passi sono nell'app, in **Prime prove › Metti Fioca sul telefono**: lì c'è anche **Mostra il QR**, per non scrivere l'indirizzo. Se non si collega: [la guida passo passo](docs/guida.md#dagli-altri-dispositivi).

> [!IMPORTANT]
> Di partenza **chiunque sia sulla tua Wi-Fi può aprire Fioca e leggere le chat**. Su una rete che non è solo tua, accendi in Impostazioni **Solo questo computer** o **Codice per gli altri dispositivi**.

## Cosa sa fare

- **Risponde e ragiona con te:** spiega, riscrive, traduce, fa i conti con una calcolatrice, cerca sul web mostrando le fonti, e per le richieste a più passi scrive un **piano** che spunta mentre lavora.
- **Legge quello che le dai:** foto, PDF (anche scansionati), Word ed Excel, e i file di una cartella del computer.
- **Ti prepara le cose:** firma, unisce e compila PDF, apre le tabelle come fogli con le formule, disegna grafici, scrive presentazioni, bozze di mail, contatti e ricette con le dosi. Sono schede da correggere: il file lo salvi tu.
- **Lavora da sola:** il **digest** delle notizie e le richieste che scegli tu, all'ora che vuoi, anche leggendo i file nuovi di una cartella.
- **Ricorda e si organizza:** chat in **progetti** con le loro istruzioni, note da tenere, ricerca, copie e esportazione. Le istruzioni e le **procedure** che usi spesso si richiamano con «/».
- **Si collega al resto:** Calendario e Promemoria sul Mac (propone, entra solo con un tuo click), **strumenti esterni** [MCP](https://modelcontextprotocol.io) con il tuo permesso, Comandi Rapidi e l'indirizzo `fioca://chiedi` per farle una domanda da altre app.
- **Programma con te:** la modalità **Coding** lavora su una tua repo, in locale: legge, scrive e lancia comandi solo dopo un tuo sì. Le chat si possono **cifrare**, con una frase di recupero.
- **Ovunque:** dal telefono sulla stessa Wi-Fi, in italiano e in inglese, e legge le risposte ad alta voce.

Le novità, versione per versione, sono nel [registro dei cambiamenti](CHANGELOG.md); come si usa ogni cosa è nella [guida](docs/guida.md).

## Che computer serve

| Computer | Cosa serve |
| --- | --- |
| **Mac** | Apple Silicon (M1 o successivo), macOS 14 o più recente |
| **Windows** | Windows 10 (22H2) o 11, a 64 bit |

Per la memoria: **8 GB** bastano per un modello piccolo, da **16 GB** in su si lavora bene. Serve anche spazio su disco, da 5 a 20 GB per il modello.

## Per partire

1. **Scarica Fioca** dalla [pagina delle versioni](https://github.com/brunelloalessio-dev/local-llm-ui/releases/latest): il file `.dmg` per Mac, il file `.exe` per Windows.
2. **Installala.** La prima volta il computer ti avvisa che l'app non è firmata: [ecco cosa premere](docs/installazione.md).
3. **Apri Fioca e segui «Prepariamo Fioca».** Prima ti fa due domande: chi può entrare e quanto restano le chat. Poi c'è una lista che controlla cosa c'è, cosa manca, e ha il tasto per sistemarlo:
   - **Ollama**, il programma gratuito che fa girare il modello: lo scarichi, lo apri, la riga si spunta da sola;
   - il **modello** consigliato per il tuo computer: un tasto lo scarica;
   - una **prova di risposta**;
   - se vuoi, la **ricerca web** (serve [Python](https://www.python.org/downloads/)) e il **telefono**.
4. **Fai le «Prime prove»**, in basso a sinistra: sei cose da provare per vedere cosa sa fare.

Se preferisci i comandi, si può fare tutto [a mano](docs/installazione.md#a-mano).

## Quale modello

| Memoria del computer | Modello | Da scaricare |
| --- | --- | --- |
| 8 GB | `gemma4:e2b-it-qat` | 4,3 GB |
| 16 GB | `gemma4:12b-it-qat` | 7,2 GB |
| 24 GB o più | `gemma4:26b-a4b-it-qat` | 16 GB |

Con una scheda video, o per provare altri modelli: [quale modello scegliere](docs/modelli.md).

## Cosa resta tuo e cosa esce

**Resta sul computer:** il modello, le chat, gli allegati, i progetti. Anche il Calendario e i Promemoria: si leggono solo con un modello che resta qui. Se la ricerca web è accesa, Fioca prima chiede: staccarla, usarla comunque o niente.

**Esce su internet:**

- le ricerche web: le parole cercate vanno a motori di ricerca pubblici, e Fioca apre le pagine che legge. Puoi spegnere **Web** sotto il riquadro;
- il controllo degli aggiornamenti, su GitHub;
- quello che Fioca passa a uno strumento esterno (anche parti della chat, degli allegati o del calendario), se quel programma va in rete per conto suo: Fioca non lo controlla. La scheda mostra cosa riceve, finché non scegli «Consenti sempre in questa chat»;
- la dettatura dal microfono del browser, dove il browser la manda fuori;
- tutta la chat, **solo se** scegli un modello online (Ollama Cloud, OpenAI, OpenRouter): sotto il riquadro c'è scritto. IBAN, codici fiscali, email e telefoni partono nascosti, le foto no.

La pagina pubblica per il telefono arriva da Vercel, ma le chat passano direttamente tra telefono e computer.

Alla prima apertura scegli quanto restano le chat: **per sempre** (già segnato) o **30 giorni**. Chi aveva già Fioca resta com'era. Con un numero di giorni, le chat che non tocchi da allora si cancellano da sole quando Fioca si riapre, tranne le due che puoi fissare in cima; negli ultimi tre giorni un riquadro te lo ricorda, se la apri. Il numero si cambia nelle Impostazioni.

## Aiuto

- [Installazione](docs/installazione.md): Mac e Windows, passo passo.
- [Quale modello](docs/modelli.md): in base al computer e a cosa ti serve.
- [Guida](docs/guida.md): tutto quello che fa, e cosa fare se qualcosa non va.
- [Cambiamenti](CHANGELOG.md).

Qualcosa non va, o hai un'idea? [Scrivilo qui](https://github.com/brunelloalessio-dev/local-llm-ui/issues/new/choose). Non incollare chat o dati personali: la pagina è pubblica.

Si può usare anche un server in formato OpenAI (LM Studio, Jan, llama.cpp, vLLM, OpenAI, OpenRouter) al posto di Ollama.

## Licenza

© 2026 Alessio Brunello. Fioca è software libero con licenza [GNU AGPL-3.0](LICENSE) e alcune [condizioni aggiuntive](NOTICE). Puoi usarla, modificarla e darla ad altri, ma:

- chi la riceve da te deve poter avere anche il codice, con la stessa licenza; lo stesso se la modifichi e la fai usare dalla rete;
- il creatore resta citato in modo visibile, e una versione modificata dice di esserlo;
- il nome «Fioca», il logo e la candela non sono concessi come marchi.

Per usi che l'AGPL non permette (un prodotto chiuso, un servizio online senza dare il codice) esiste una licenza commerciale a parte: apri una [segnalazione](https://github.com/brunelloalessio-dev/local-llm-ui/issues) per parlarne. Quello che scrivi e le risposte che ottieni restano tuoi. Nessuna garanzia. Le versioni fino alla 1.13.2 restano con la licenza di allora. Vuoi contribuire? Leggi [CONTRIBUTING.md](CONTRIBUTING.md).

## Per chi sviluppa

[Come è fatta Fioca](docs/come-e-fatta.md) racconta le scelte; [Sviluppo](docs/sviluppo.md) spiega come lavorarci; [AGENTS.md](AGENTS.md) ha le regole per gli agenti che scrivono codice qui.
