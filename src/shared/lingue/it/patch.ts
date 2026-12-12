// Changes to files the model proposes: the card under the answer, the sheet with the changes and the switch in the Settings.
export const patch = {
  gone: 'Questa scheda non c’è più.',
  off: 'Le modifiche ai file proposte dal modello sono spente nelle Impostazioni.',
  noBackup: 'Il testo di prima non c’è più: non si può tornare indietro.',
  failed: 'Non è riuscito a scrivere il file.',
  /** @param count How many files. */
  cardTitle: (count: number) => `Modifiche proposte · ${count} file`,
  see: 'Vedi',
  apply: 'Applica',
  applyAll: 'Applica tutte',
  no: 'Non ora',
  applied: 'Modifiche applicate.',
  undo: 'Annulla',
  undone: 'Modifiche annullate: i file sono come prima.',
  dropped: 'Modifiche non applicate.',
  closed: 'Chiudi',
  /** @param added Lines that come in. @param removed Lines that go out. */
  counts: (added: number, removed: number) => `+${added} −${removed}`,
  /** @param number The edit, starting from 1. */
  edit: (number: number) => `Modifica ${number}`,
  before: 'Prima',
  after: 'Dopo',
  empty: '(niente)',
  settings: {
    title: 'Modifiche ai file proposte dal modello',
    text: 'Se nomini un file nel messaggio, il modello può proporre di cambiarlo. Vedi le modifiche e le applichi tu con «Applica»: da solo non scrive mai. Il testo di prima si tiene per 30 giorni e «Annulla» lo rimette, se il file non è stato cambiato nel frattempo.'
  }
}
