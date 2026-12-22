// The translator for two people in front of the same screen.
export const face = {
  title: 'Traduttore a due',
  /** @param language The language of that half, by its own name. */
  half: (language: string) => `Metà in ${language}`,
  language: 'Lingua',
  turn: 'Gira la metà di fronte',
  close: 'Chiudi',
  note: 'Resta sul computer e non si salva.',
  problems: {
    online: 'Il modello scelto è online: per il traduttore serve uno che resta sul computer.',
    busy: 'Il computer sta rispondendo a un’altra domanda: riprova tra poco.',
    failed: 'Non è riuscita: riprova.'
  }
}
