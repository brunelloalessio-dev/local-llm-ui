// «Scarica un modello», from the model menu of the message box: the sheet with the suggested models.
export const modelDownload = {
  /** The line at the bottom of the model menu. */
  menu: 'Scarica un modello…',
  title: 'Scarica un modello',
  subtitle: 'Restano su questo computer e rispondono anche senza internet.',
  suggested: 'Consigliato per questo computer',
  download: 'Scarica',
  stop: 'Ferma',
  /** What each model is good for, in one line. */
  uses: {
    small: 'Piccolo e veloce, per computer con poca memoria.',
    light: 'Leggero, va bene con gli strumenti.',
    balanced: 'Equilibrato tra velocità e bravura.',
    code: 'Per leggere e scrivere codice.',
    daily: 'Bravo e veloce: quello di tutti i giorni di Fioca.',
    best: 'Il più bravo, ma più lento e pesante.'
  },
  /** Added after the use of a model made for Ollama's MLX engine. */
  mlx: 'Versione MLX, più veloce su questo Mac.',
  /** @param size The free space, as `120 GB`. */
  free: (size: string) => `Spazio libero sul disco: ${size}.`,
  allThere: 'Hai già tutti i modelli dell’elenco.',
  otherLabel: 'Oppure il nome di un altro modello di Ollama',
  otherPlaceholder: 'per esempio llama3.2:3b',
  /** Under the field, once the name says a size. @param size The guess, as `4,8 GB`. @param fit Whether it fits, as a short word or empty. */
  estimate: (size: string, fit: string) => `Dal nome: circa ${size}${fit ? ` · ${fit}` : ''} (è una stima).`,
  hubLabel: 'Cerca su Hugging Face',
  hubPlaceholder: 'per esempio qwen3',
  hubNote: 'La ricerca va su huggingface.co: il testo cercato esce da questo computer.',
  hubBusy: 'Cerco…',
  hubNone: 'Nessun risultato.',
  hubOffline: 'Non riesco a raggiungere Hugging Face. L’elenco consigliato resta qui sotto.',
  hubSizeUnknown: 'grandezza non nota',
  badName: 'Il nome non va bene: lettere, numeri e . : / - soltanto.',
  /** @param name The model. @param percent How much is downloaded. */
  progress: (name: string, percent: number) => `Scarico «${name}» · ${percent}%`,
  /** @param name The model. */
  starting: (name: string) => `Comincio a scaricare «${name}»…`,
  /** @param name The model. */
  done: (name: string) => `«${name}» è pronto: lo trovi nel menu del modello.`,
  useHere: 'Usalo in questa chat',
  /** @param name The model already downloading. */
  busy: (name: string) => `Sta già scaricando «${name}»: aspetta che finisca.`
}
