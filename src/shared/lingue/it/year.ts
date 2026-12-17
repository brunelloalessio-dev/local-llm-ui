// «Il tuo anno con Fioca»: la finestra di fine anno e il suo tasto nelle Impostazioni.
export const year = {
  /** @param year L'anno */
  title: (year: number) => `Il tuo anno con Fioca, ${year}`,
  /** The button in Settings › Data. */
  open: 'Mostra il tuo anno',
  note: 'Numeri calcolati sul computer dalle chat che ci sono ora. Nessun testo esce.',
  chats: 'chat tue',
  sent: 'messaggi scritti',
  answers: 'risposte ricevute',
  automatic: 'chat delle automazioni',
  /** @param day Il giorno, già scritto @param count Quanti messaggi */
  busiest: (day: string, count: number) => `Il giorno più pieno: ${day}, ${count} messaggi`,
  /** @param model Il nome del modello */
  topModel: (model: string) => `Il modello di quest’anno: ${model}`,
  /** @param days Giorni di conservazione */
  kept: (days: number) => `Le chat si tengono ${days} giorni: quelle più vecchie non sono nei numeri.`,
  empty: 'Ancora niente da contare: i numeri partono dalla prossima chat.',
  close: 'Chiudi'
}
