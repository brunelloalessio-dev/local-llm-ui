// The small window that opens with a shortcut, over any app.
export const quick = {
  placeholder: 'Chiedi a Fioca…',
  hint: 'Invio manda · ⌘Invio apre la chat · Esc chiude',
  hintOther: 'Invio manda · Ctrl+Invio apre la chat · Esc chiude',
  waiting: 'Attendo il modello…',
  copied: (text: string) => `Copiato: «${text}»`,
  stop: 'Ferma',
  /** The button that photographs the window in front. */
  photograph: 'Fotografa la finestra qui dietro',
  /** @param name The window whose photo goes with the question. */
  windowOf: (name: string) => `Con una foto di «${name}»`,
  anotherWindow: 'Un’altra',
  withoutWindow: 'Togli',
  // The /rapido page, made to sit on the Home screen of the phone.
  page: {
    title: 'Chiedi a Fioca',
    placeholder: 'Scrivi o incolla qui…',
    ask: 'Chiedi',
    summarize: 'Riassumi',
    translate: 'Traduci',
    open: 'Apri la chat'
  }
}
