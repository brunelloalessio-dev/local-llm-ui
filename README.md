# Fioca

**Il tuo assistente AI che gira sul tuo computer, e lo usi anche dal telefono.** In italiano, senza abbonamenti e senza account.

[![Ultima versione](https://img.shields.io/github/v/release/brunelloalessio-dev/local-llm-ui?label=versione&color=e7a33a)](https://github.com/brunelloalessio-dev/local-llm-ui/releases/latest)
[![Mac e Windows](https://img.shields.io/badge/Mac%20e%20Windows-555)](#per-partire)
[![licenza AGPL-3.0](https://img.shields.io/badge/licenza-AGPL--3.0-555)](LICENSE)

[English](README.en.md)

<p align="center">
  <img src="docs/immagini/fioca-computer.png" alt="Fioca sul computer: lo storico delle chat a sinistra, la candela di una chat nuova al centro" width="72%">
  <img src="docs/immagini/fioca-telefono.png" alt="Fioca sul telefono, con il tema chiaro e una chat aperta" width="21%">
</p>
<p align="center">
  <img src="docs/immagini/fioca-schede.png" alt="Una risposta con le spese del mese in una tabella e in un grafico" width="72%">
</p>

Il modello sta sul tuo computer, lo fa girare [Ollama](https://ollama.com) (gratis). Fioca è la finestra con cui ci parli: dal computer, e dal telefono quando sei sulla stessa Wi-Fi.

**È per te se** vuoi un assistente che legga anche le cose private (bollette, contratti, buste paga) senza mandarle in giro, e non sei del mestiere. **Non è per te se** ti serve il modello più bravo del mondo: uno che gira in casa è più debole, e Fioca non finge il contrario.

## Cosa sa fare

- **Risponde e scrive:** spiega, riscrive, traduce, cerca sul web con le fonti, e fa i conti con una calcolatrice vera.
- **Legge le tue carte:** foto, PDF (anche scansionati), Word, Excel, libri. Confronta bollette e preventivi, trova le scadenze, traduce un documento intero.
- **Prepara, e decidi tu:** lettere, PDF da firmare o compilare, tabelle, presentazioni, eventi e promemoria. Sono schede da correggere: niente si salva o parte senza un tuo clic.
- **Ascolta:** vocali di WhatsApp e riunioni diventano testo, sul computer.
- **Lavora da sola:** le notizie ogni mattina, o le richieste che scegli tu, all'ora che vuoi.
- **Tiene in ordine:** progetti con i loro documenti, ricerca, liste, copie, chat cifrate.
- **Programma con te:** la modalità **Coding** lavora su una tua repo, dopo i tuoi sì.

Come si usa ogni cosa è nella [guida](docs/guida.md); le novità sono nel [registro dei cambiamenti](CHANGELOG.md).

## Per partire

| Computer | Cosa serve | Modello consigliato |
| --- | --- | --- |
| **Mac** con chip Apple (M1 o dopo), macOS 14 | 16 GB di memoria per lavorare bene, 8 per cose semplici | 8 GB: `gemma4:e2b-it-qat` (4,3 GB) |
| **Windows** 10 (22H2) o 11, 64 bit | lo stesso; con una scheda video va molto più veloce | 16 GB: `gemma4:12b-it-qat` (7,2 GB) |
| | | 24 GB o più: `gemma4:26b-a4b-it-qat` (16 GB) |

1. **Scarica Fioca** dalla [pagina delle versioni](https://github.com/brunelloalessio-dev/local-llm-ui/releases/latest): il `.dmg` per Mac, il `.exe` per Windows.
2. **Installala.** La prima volta il computer avvisa che l'app non è firmata: [ecco cosa premere](docs/installazione.md).
3. **Segui «Prepariamo Fioca».** Una lista controlla cosa manca (Ollama, il modello, e se vuoi la ricerca web e il telefono) e ha il tasto per sistemarlo. Mentre il modello si scarica, **Guarda un esempio** ti fa provare senza.
4. **Fai le «Prime prove»**, in basso a sinistra: sei cose da provare.

Con un'altra memoria o una scheda video: [quale modello scegliere](docs/modelli.md). Al posto di Ollama va bene anche LM Studio, Jan o un altro server in formato OpenAI.

## Dal telefono

Con Fioca aperta sul computer e il telefono sulla stessa Wi-Fi:

- **iPhone:** in Safari apri `http://lume.local:8787`, poi **Condividi › Aggiungi a Home**.
- **Android:** in Chrome apri [lume-lemon-eight.vercel.app](https://lume-lemon-eight.vercel.app), premi **Installa l'app** e consenti la rete locale.

Se non si collega: [la guida passo passo](docs/guida/telefono.md).

> [!IMPORTANT]
> Di partenza **chiunque sia sulla tua Wi-Fi può aprire Fioca e leggere le chat**. Su una rete che non è solo tua, accendi in Impostazioni **Solo questo computer** o **Codice per gli altri dispositivi**.

## Cosa resta tuo e cosa esce

**Resta sul computer:** il modello, le chat, gli allegati, i progetti, il Calendario.

**Esce su internet solo:**

- con **Web** acceso, le parole cercate, verso motori di ricerca pubblici, e le pagine che apre;
- il controllo degli aggiornamenti, su GitHub;
- quello che passi a uno strumento esterno, se quel programma va in rete;
- la dettatura, dove il browser la manda fuori;
- tutta la chat, **solo se** scegli un modello online: c'è scritto sotto il riquadro.

Prima di leggere cose private con **Web** acceso, Fioca chiede. I particolari: [cosa resta tuo](docs/guida/dati.md).

## Perché «Fioca»

> *Una luce fioca è meglio del buio.* (*A dim light beats the dark.*)

In italiano *fioca* vuol dire **debole** (in inglese *faint* o *dim*): la luce di una candela lontana. È un nome onesto. Ma è sempre lì: non costa niente, non ha limiti, non si spegne se cade la rete. Un giorno, se i modelli locali cresceranno abbastanza, potrà chiamarsi *Ardente*.

## Aiuto

[Installazione](docs/installazione.md) · [Quale modello](docs/modelli.md) · [Guida](docs/guida.md) · [Problemi comuni](docs/guida.md#problemi-comuni) · [Cambiamenti](CHANGELOG.md)

Qualcosa non va, o hai un'idea? [Scrivilo qui](https://github.com/brunelloalessio-dev/local-llm-ui/issues/new/choose). Non incollare chat o dati personali: la pagina è pubblica.

## Licenza

© 2026 Alessio Brunello. Fioca è software libero con licenza [GNU AGPL-3.0](LICENSE) e alcune [condizioni aggiuntive](NOTICE). Puoi usarla, modificarla e darla ad altri, ma:

- chi la riceve da te deve poter avere anche il codice, con la stessa licenza; lo stesso se la modifichi e la fai usare dalla rete;
- il creatore resta citato in modo visibile, e una versione modificata dice di esserlo;
- il nome «Fioca», il logo e la candela non sono concessi come marchi.

Per usi che l'AGPL non permette (un prodotto chiuso, un servizio online senza dare il codice) esiste una licenza commerciale a parte: apri una [segnalazione](https://github.com/brunelloalessio-dev/local-llm-ui/issues) per parlarne. Quello che scrivi e le risposte che ottieni restano tuoi. Nessuna garanzia. Le versioni fino alla 1.13.2 restano con la licenza di allora. Vuoi contribuire? Leggi [CONTRIBUTING.md](CONTRIBUTING.md).

## Per chi sviluppa

[Come è fatta Fioca](docs/come-e-fatta.md) racconta le scelte; [Sviluppo](docs/sviluppo.md) spiega come lavorarci; [AGENTS.md](AGENTS.md) ha le regole per gli agenti che scrivono codice qui.
