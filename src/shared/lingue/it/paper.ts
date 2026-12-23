/** The button that photographs a paper, and the card of a letter or a bill that arrived. */
export const paper = {
  button: 'Fotografa una carta',
  /** ! Sent as the message: `asksPaper` recognises it in every language. */
  request: 'Cosa mi è arrivato?',
  title: 'Carta fotografata',
  /** What Fioca answers above the card. */
  answer: {
    /** @param name What the paper is, such as «Convocazione». */
    card: (name: string) => (name ? `${name}: ecco cosa dice.` : 'Ecco cosa dice.'),
    receipt: 'È uno scontrino: controlla la scheda qui sotto.',
    contact: 'È un biglietto da visita: controlla i dati prima di salvarlo.'
  },
  amount: 'Importo in euro',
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
  legal: 'Fioca dice cosa c’è scritto. Non dà pareri legali.',
  check: 'Controlla data, importo e progetto.'
}
