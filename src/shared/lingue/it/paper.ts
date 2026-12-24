/** The button that photographs a paper, and the card of a letter or a bill that arrived. */
export const paper = {
  button: 'Fotografa una carta',
  /** ! Sent as the message: `asksPaper` recognises it in every language. It may be a letter, a fridge, an exercise. */
  request: 'Guarda questa foto: che cos’è?',
  title: 'Carta fotografata',
  /** What Fioca answers above the card. */
  answer: {
    /** @param name What the paper is, such as «Convocazione». */
    card: (name: string) => (name ? `${name}: ecco cosa dice.` : 'Ecco cosa dice.'),
    receipt: 'È uno scontrino: controlla la scheda qui sotto.',
    /** @param title The title on the photo, if any. */
    table: (title: string) => `${title ? `${title}: ecco` : 'Ecco'} la tabella della foto.`,
    contact: 'È un biglietto da visita: controlla i dati prima di salvarlo.',
    exercise: 'Ti aiuto, ma il risultato non te lo dico.',
    /** The recipes from the photo of a fridge. */
    fridge: {
      list: 'Spesa',
      seen: (things: string) => `Nella foto vedo: ${things}.`,
      all: 'Hai già tutto.',
      buy: (things: string) => `Nella foto non c’è: **${things}**.`,
      staples: 'Sale, pepe, olio e acqua li do per scontati.'
    },
    /** Beside a translated line with a number that is not on the sign. */
    check: 'numero da controllare'
  },
  /** The card of an exercise, with one hint at a time. */
  exercise: {
    title: 'Aiutami, ma non dirmelo',
    start: 'Scrivi cosa sai e cosa ti chiede, poi cerca cosa li lega.',
    /** @param at Which hint. @param total How many there are. */
    count: (at: number, total: number) => (at === total ? 'Ultimo indizio' : `Indizio ${at} di ${total}`),
    label: 'Il tuo risultato',
    check: 'Controlla',
    next: 'Un altro indizio',
    tell: 'Dimmi il risultato',
    result: (result: string) => `Risultato: ${result}`,
    right: 'Giusto!',
    part: 'Giusto, ma ne manca uno.',
    wrong: 'Non è questo. Riprova, o prendi un altro indizio.',
    unsure: 'Questo risultato l’ha trovato solo il modello: Fioca non l’ha potuto controllare.'
  },
  /** The card of a table photographed. */
  table: {
    title: 'Tabella dalla foto',
    size: (rows: number, columns: number) => `${rows} righe, ${columns} colonne`,
    /** @param count How many cells are in amber. */
    doubts: (count: number) => (count === 1 ? '1 cella da controllare' : `${count} celle da controllare`),
    sure: 'Riletta: i numeri tornano.',
    missing: 'Nella foto c’è almeno una riga che qui manca.',
    /** @param count How many rows are not in the small view. */
    more: (count: number) => (count === 1 ? 'e un’altra riga' : `e altre ${count} righe`),
    /** For a screen reader. @param cell What is written in it. */
    check: (cell: string) => `${cell || 'vuota'}, da controllare`,
    right: 'È giusta'
  },
  amount: 'Importo in euro',
  /** The notice read from its QR code: Fioca shows it, and never pays. */
  notice: {
    exact: 'Importo preso dal codice QR pagoPA.',
    /** The sum on the card is not the one of the code. @param sum The one of the code. */
    other: (sum: string) => `Questo codice avviso è per ${sum} euro.`,
    code: 'Codice avviso pagoPA',
    creditor: 'Codice fiscale dell’ente',
    copy: 'Copia il codice avviso',
    copied: 'Copiato'
  },
  byWhen: 'Entro quando',
  sameDay: 'Controlla che sia la stessa data.',
  noDay: 'Non ho trovato una data. Se c’è, scrivila tu.',
  /** The date the model gave is nowhere in the text of the photo. */
  notSeen: 'Questa data non la ritrovo nella foto: guardala bene.',
  past: 'Questa data è già passata.',
  crop: 'Il punto della foto con la data',
  openPhoto: 'Apri la foto',
  todo: 'Cosa fare',
  twoWays: 'Letto in due modi. Qual è giusto?',
  once: 'Letto da una parte sola. È giusto?',
  /** @param value The number or the day. */
  right: (value: string) => `Giusto: ${value}`,
  remind: 'Ricordamelo',
  keep: 'Metti nel progetto',
  put: 'Metti',
  cancel: 'Annulla',
  reply: 'Rispondi',
  replyRequest: 'Scrivi una lettera di risposta a questa carta.',
  project: 'Progetto',
  /** @param document Name of the document. @param project Name of the project. */
  kept: (document: string, project: string) => `«${document}» è nel progetto ${project}.`,
  /** @param day The day, in words. */
  reminded: (day: string) => `Promemoria aggiunto per il ${day}.`,
  /** Where there are no Reminders. @param day The day, in words. */
  remindedFile: (day: string) => `Si è aperto un file per il calendario, per il ${day}.`,
  legal: 'Fioca dice cosa c’è scritto. Non dà pareri legali.',
  check: 'Controlla data, importo e progetto.'
}
