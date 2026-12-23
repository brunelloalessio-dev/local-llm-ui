import type { ReviewProblem } from '../../bookReview'

/** The review of a book, a chapter a day. */
export const bookReview = {
  open: 'Ripassa',
  /** @param name The book. */
  openOf: (name: string) => `Ripassa «${name}», un capitolo al giorno`,
  /** @param name The book. */
  title: (name: string) => `Ripasso: ${name}`,
  subtitle: 'Un capitolo al giorno: dieci righe, la mappa e cinque schede.',
  /** @param at The chapter, from 1. @param total How many there are. */
  position: (at: number, total: number) => `${at} di ${total}`,
  today: (at: number, total: number) => `Oggi · capitolo ${at} di ${total}`,
  other: (at: number, total: number) => `Capitolo ${at} di ${total}`,
  previous: 'Capitolo prima',
  next: 'Capitolo dopo',
  prepare: 'Prepara il capitolo',
  preparing: 'Leggo il capitolo…',
  /** @param part Which part. @param total Of how many. */
  part: (part: number, total: number) =>
    total > 1 ? `Leggo il capitolo, parte ${part} di ${total}…` : 'Leggo il capitolo…',
  stop: 'Ferma',
  lines: 'In breve',
  linesNote: 'Un clic su una riga apre il libro dove lo dice.',
  /** @param line The line. */
  openLine: (line: string) => `Apri il libro dove dice: ${line}`,
  map: 'Mappa del capitolo',
  partial: 'Il capitolo è molto lungo: ne ho letto solo una parte.',
  /** @param count How many cards. */
  cards: (count: number) => (count === 1 ? '1 scheda da oggi' : `${count} schede da oggi`),
  cardsNote: 'Le schede vanno in una chat del progetto, che si vede anche dal telefono.',
  noCards: 'Da questo capitolo non sono uscite schede sicure.',
  skip: 'Salta',
  skipped: 'Capitolo saltato.',
  done: 'Fatto: le schede sono in «Carte di oggi».',
  study: 'Apri le carte di oggi',
  tomorrow: 'Il prossimo capitolo è per domani.',
  goOn: 'Vai già al prossimo',
  over: 'Hai finito il libro. Le schede continuano a tornare in «Carte di oggi».',
  none: 'In questo documento non trovo capitoli.',
  problems: {
    online: 'Serve un modello che resta su questo computer: il libro non esce da qui.',
    busy: 'Il modello sta facendo altro. Riprova tra poco.',
    model: 'Il modello non risponde. Controlla che sia acceso.',
    unread: 'Di questo capitolo il modello non ha scritto niente che si ritrovi nel libro. Riprova.',
    gone: 'Il libro non c’è più, o è cambiato.',
    stopped: ''
  } as Record<ReviewProblem, string>,
  /** The chat with the cards. @param name The book. */
  chat: (name: string) => `Ripasso: ${name}`,
  asked: (chapter: string) => `Schede del capitolo «${chapter}»`,
  cardsReady: (count: number, chapter: string) =>
    `${count === 1 ? 'Una scheda' : `${count} schede`} dal capitolo «${chapter}». Tornano da sole in **Carte di oggi**.`
}
