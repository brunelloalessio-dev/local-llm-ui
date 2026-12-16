// The warnings before chats are deleted.
export const expiry = {
  /** @param days Days left. */
  when: (days: number) => (days <= 0 ? 'da oggi' : days === 1 ? 'da domani' : `tra ${days} giorni`),
  /** @param days Days left of the last chat to go. */
  within: (days: number) => (days === 1 ? 'entro domani' : `entro ${days} giorni`),
  /**
   * @param count Chats expiring.
   * @param when When they go.
   */
  sentence: (count: number, when: string) => `${count} chat ${count === 1 ? 'si cancella' : 'si cancellano'} ${when}.`,
  forever: 'nelle Impostazioni del computer metti 0 giorni (per sempre).',
  /** @param forever How to keep everything. */
  full: (forever: string) => `Hai già due chat in cima: per non perderne altre, ${forever}`,
  pinHint: 'Per tenerne una, fissala in cima.',
  /**
   * @param hint How to keep one.
   * @param forever How to keep everything.
   */
  onlyTwo: (hint: string, forever: string) => `${hint} Se ne fissano al massimo due: per tenerle tutte, ${forever}`,
  region: 'Chat che si cancellano',
  onReopen: 'Succede quando Fioca si riapre sul computer.',
  show: 'Guarda quali',
  ok: 'Va bene',
  title: 'Chat in scadenza',
  none: 'Nessuna chat sta per essere cancellata. Lo decidi in Impostazioni › Dati.',
  /** @param when When it goes. */
  goes: (when: string) => `Si cancella ${when}`,
  pin: 'Fissa in cima',
  /** @param title Title of the chat. */
  pinNamed: (title: string) => `Fissa in cima ${title}`,
  openingIsNotEnough: 'Aprirla non basta a tenerla.'
}
