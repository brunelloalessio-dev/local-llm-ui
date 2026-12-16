// The small summary of how the models were used, in the Data tab of the Settings.
export const usage = {
  title: 'Come vanno i modelli',
  /** The outcomes of «Prova» kept on this computer. */
  trials: 'Prove degli strumenti',
  /** @param right Right choices @param total Questions @param seconds Average @param day When */
  trialLine: (right: number, total: number, seconds: string, day: string) =>
    `${right} su ${total} · ${seconds} s a domanda · ${day}`,
  note: 'Solo numeri, sul computer: quale modello, quanto ci ha messo, quanto era pieno il contesto e con che tipo di richiesta ha sbagliato. Nessun testo delle chat.',
  show: 'Mostra',
  empty: 'Ancora niente da mostrare: i numeri partono dalla prossima risposta.',
  /** @param days quanti giorni */
  period: (days: number) => `Ultimi ${days} giorni`,
  answers: 'Risposte',
  seconds: 'Secondi a risposta',
  context: 'Contesto usato',
  total: 'In tutto',
  /** @param count risposte nel giorno più pieno */
  busiestDay: (count: number) => `Il giorno più pieno: ${count}`,
  votes: 'Voti',
  errors: 'Errori',
  /** The kinds of request in the line of errors. */
  failedKinds: {
    photo: 'con foto',
    document: 'con documento',
    long: 'messaggio lungo',
    web: 'con il Web',
    coding: 'in Coding'
  },
  votesNote: 'I voti contano le risposte che hanno ancora una chat.',
  /** @param good voti buoni @param bad voti da migliorare */
  votesOf: (good: number, bad: number) => `${good} buoni · ${bad} da migliorare`,
  /** @param token media dei token @param percent quanto del contesto in uso */
  contextOf: (token: number, percent: number) => `${token} token (${percent}%)`,
  /** @param now secondi di questa settimana @param before secondi della settimana prima */
  weekOf: (now: number, before: number) => `Questa settimana ${now} s, la settimana prima ${before} s`,
  slower: 'più lento',
  faster: 'più veloce',
  reset: 'Azzera i numeri',
  resetDone: 'Numeri azzerati. I voti restano sulle risposte.'
}
