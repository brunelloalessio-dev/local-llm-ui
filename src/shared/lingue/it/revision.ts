// A text revised by the model: the card under the answer and the panel beside the chat.
export const revision = {
  title: 'Revisione',
  /** @param count How many changes. */
  card: (count: number) => `${count} ${count === 1 ? 'modifica proposta' : 'modifiche proposte'}`,
  open: 'Apri la revisione',
  close: 'Chiudi',
  /** @param decided Changes already decided. @param total All the changes. */
  progress: (decided: number, total: number) => `${decided} di ${total} decise`,
  acceptAll: 'Accetta tutte',
  rejectAll: 'Rifiuta tutte',
  accept: 'Accetta questa modifica',
  reject: 'Rifiuta questa modifica',
  reset: 'Rimetti in attesa',
  copy: 'Copia il testo',
  copied: 'Copiato',
  save: 'Salva come Word',
  saved: 'Salvato',
  note: 'Il testo qui sotto ha solo le modifiche accettate: quelle in attesa restano come erano.',
  failed: 'Non è riuscito.'
}
