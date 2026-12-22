# Quale modello scegliere

Un modello più grande risponde meglio, ma vuole più memoria e scrive più piano. La regola: **deve starci comodo**. Se il computer comincia ad andare a scatti, scendi di una taglia.

Pesi e funzioni vengono dalla [libreria di Ollama](https://ollama.com/library), controllata il 7 dicembre 2026. Con Fioca è stato provato a lungo solo `gemma4:26b-a4b-it-qat`: gli altri sono consigli in base al peso e alle funzioni dichiarate.

Non devi fare i conti: **Prepariamo Fioca** guarda il tuo computer, propone il modello di queste tabelle e lo scarica con un tasto. Su Windows legge la memoria delle sole schede NVIDIA: con le altre va secondo la memoria del computer.

Fioca chiede al modello di rispondere nella lingua del tuo messaggio: vedi [La lingua](guida/primi-passi.md#la-lingua).

## Quanta memoria hai

- **Mac:** menu  › **Informazioni su questo Mac** › Memoria.
- **Windows:** **Impostazioni › Sistema › Informazioni** › RAM installata. Per la scheda video: **Gestione attività** (Ctrl+Maiusc+Esc) › **Prestazioni** › **GPU** › Memoria GPU dedicata.

## Sul Mac

| Memoria | Modello consigliato | Da scaricare | Memoria della chat | Alternativa |
| --- | --- | --- | --- | --- |
| 8 GB | `gemma4:e2b-it-qat` | 4,3 GB | 8192 | `qwen3.5:4b` (circa 4 GB) |
| 16 GB | `gemma4:12b-it-qat` | 7,2 GB | 16384 | `qwen3.5:9b` (circa 7 GB) |
| 24 GB | `gemma4:26b-a4b-it-qat` | 16 GB | 16384 | `gemma4:12b-it-qat` se tieni molte app aperte |
| 32 GB | `gemma4:26b-a4b-it-qat` | 16 GB | 16384 | `qwen3.8:27b` (18 GB) |
| 48 GB o più | `gemma4:31b-it-qat` | 19 GB | 16384 o 32768 | `qwen4:35b-a3b` (circa 36 GB) |

**Memoria della chat** è quanto testo il modello tiene a mente, contato in token (pezzi di parola). In Fioca è **Memoria della chat (token)** nelle Impostazioni.

Con 8 GB si fanno cose semplici: chiudi le altre app e non aspettarti miracoli.

## Su un PC Windows

Qui conta la **scheda video**. Se il modello entra nella sua memoria va veloce; se non ci sta, Ollama usa anche la memoria normale e rallenta parecchio.

| Scheda video | Modello consigliato |
| --- | --- |
| Nessuna scheda dedicata | scendi di una taglia rispetto alla tabella del Mac, secondo la RAM, e non oltre `gemma4:12b-it-qat` |
| 6–8 GB | `gemma4:e2b-it-qat` o `qwen3.5:4b` |
| 10–12 GB | `gemma4:12b-it-qat` |
| 20–24 GB | `gemma4:26b-a4b-it-qat` |

Senza scheda dedicata le risposte arrivano piano, anche con modelli piccoli.

## Secondo cosa ti serve

| Ti serve | Cosa scegliere |
| --- | --- |
| Domande di tutti i giorni, scrivere, riassumere, tradurre | la riga della tua memoria |
| Guardare foto | `gemma4` o `qwen3.5`. **Non** `gpt-oss`, che non vede le immagini |
| Ricerca web e digest | un modello che sa usare gli strumenti: tutti quelli di questa pagina |
| Risposte più svelte | una taglia più piccola, e **Ragiona** spento |
| Documenti lunghi | più memoria della chat, se il computer la regge |

`gpt-oss:20b` (14 GB, da 24 GB di memoria) è un'altra prova possibile, se non ti serve guardare foto.

## Cambiare modello

1. Scaricalo:

   ```bash
   ollama pull gemma4:12b-it-qat
   ```

2. In Fioca sceglilo nel selettore sotto il riquadro: vale per quella chat e diventa anche quello delle chat nuove.
3. Il nome si può anche scrivere a mano in **Impostazioni › Modello delle chat nuove**.
4. Nelle Impostazioni metti la **Memoria della chat**. Se il modello non si carica, abbassala.

Per vedere quelli che hai: `ollama list`. Per toglierne uno e liberare spazio: `ollama rm` seguito dal nome.

## Con LM Studio o Jan

Al posto di Ollama va bene anche uno di questi due programmi, provati il 22 dicembre 2026 (LM Studio 0.4.32 e Jan 0.8.8, con Qwen3 4B): Fioca li trova da sola, chatta e usa gli strumenti. Accendi il loro server locale, poi in **Impostazioni › Modello › Server del modello** scegli **Formato OpenAI** e tocca **Usa…**.

Una cosa da sistemare prima: il **contesto** del modello va portato ad almeno 16.000 (*Context Length* in LM Studio, *Context Size* in Jan). Jan parte da 8.192, che le istruzioni di Fioca riempiono quasi da sole: se non basta, Fioca lo dice sotto la risposta.

## Modelli online

Fioca può usare anche i modelli di Ollama Cloud o un server in formato OpenAI. Vanno anche su un computer piccolo, ma **le chat escono dal computer** e il servizio può essere a pagamento. Vedi la [guida](guida/primi-passi.md#il-modello).
