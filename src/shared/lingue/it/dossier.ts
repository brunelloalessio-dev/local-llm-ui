import type { DossierProblem } from '../../dossier'
import type { FactKind } from '../../documentFacts'

/** The dossier of a project: one page for a thing of the house. */
export const dossier = {
  menu: 'Fascicolo',
  /** @param name Name of the project. */
  title: (name: string) => `Fascicolo: ${name}`,
  subtitle: 'Documenti, scadenze, spese e contatti messi insieme da Fioca.',
  empty: 'Ancora niente. Aggiungi al progetto una polizza, una ricevuta o una bolletta.',
  /** What is good until a day. */
  covers: { policy: 'Assicurazione', contract: 'Contratto' },
  /** @param what One of `covers`. */
  until: (what: string) => `${what} fino al`,
  untilPast: (what: string) => `${what}: scaduta il`,
  spent: (year: number) => `Speso nel ${year}`,
  /** @param amount Euros of the year before. */
  before: (year: number, amount: string) => `Nel ${year}: ${amount}`,
  next: 'Prossima scadenza',
  count: (documents: number) => (documents === 1 ? '1 documento' : `${documents} documenti`),
  /** @param document The document it comes from. */
  openAt: (document: string) => `Apri «${document}»`,
  page: (page: number) => `pag. ${page}`,
  documents: 'Documenti',
  kinds: {
    policy: 'Polizze',
    contract: 'Contratti',
    bill: 'Bollette',
    receipt: 'Ricevute',
    letter: 'Lettere ricevute',
    other: 'Altri',
    unread: 'Da leggere'
  } as Record<FactKind | 'unread', string>,
  /** The row of months: deadlines, events and documents. */
  timeline: {
    title: 'Linea del tempo',
    /** For a screen reader. @param month Its name and year. @param count How many things are in it. */
    month: (month: string, count: number) => `${month}: ${count === 1 ? '1 cosa' : `${count} cose`}`,
    /** The name of the row for a screen reader. */
    months: 'Mesi',
    added: 'Documento aggiunto',
    chat: 'Apri la chat'
  },
  days: 'Scadenze e date',
  past: 'già passata',
  sums: 'Spese',
  noDay: 'senza data',
  /** @param count Sums left out of the total. */
  undated: (count: number) =>
    count === 1 ? '1 spesa senza data non contata' : `${count} spese senza data non contate`,
  toPay: 'da pagare',
  people: 'Contatti',
  letters: 'Lettere scritte',
  chats: 'Chat',
  /** @param count Documents never read for the dossier. */
  read: (count: number) => (count === 1 ? 'Leggi 1 documento nuovo' : `Leggi ${count} documenti nuovi`),
  readNote: 'Il modello li legge una volta sola, qui sul computer. Ogni numero si ricontrolla nel documento.',
  /** @param name The document being read. */
  reading: (name: string, at: number, total: number) => `Leggo ${at} di ${total}: ${name}`,
  stop: 'Ferma',
  problems: {
    online: 'Il modello del progetto è online: i documenti restano qui e non li legge.',
    busy: 'Il modello sta rispondendo in una chat. Riprova tra poco.',
    model: 'Il modello non risponde. Controlla che sia acceso e riprova.',
    unread: 'Un documento non si è letto bene: riprova. Finché manca, le sue spese non contano.',
    gone: 'Quel documento non c’è più, o è cambiato.'
  } as Record<DossierProblem, string>,
  onComputer: 'Scadenze e spese si vedono nella finestra di Fioca sul computer.',
  note: 'Contano solo le spese con una data, fino a oggi.',
  home: {
    button: 'Se non ci sono io',
    title: 'Se non ci sono io',
    note: 'Per chi resta a casa',
    call: 'Chi chiamare',
    due: 'Cosa scade',
    contracts: 'Contratti e polizze, e dove sta la carta',
    empty: 'Nei documenti non c’è ancora niente di questo: apri un Fascicolo e falli leggere.'
  },
  call: {
    open: 'Foglio per la telefonata',
    /** @param name Name of the project. */
    title: (name: string) => `Telefonata: ${name}`,
    subtitle: 'Il numero cliente e l’ultima bolletta vengono dai documenti. Il resto scrivilo tu.',
    firm: 'Chi chiami',
    account: 'Numero cliente',
    lastBill: 'Ultima bolletta',
    /** @param document Name of the file. @param period Its days, or empty. @param total Its total, or empty. */
    bill: (document: string, period: string, total: string) => [document, period, total].filter(Boolean).join(' · '),
    noBill: 'Nessuna bolletta nei documenti.',
    ask: 'Cosa chiedere',
    operator: 'Nome dell’operatore',
    number: 'Numero di pratica',
    keep: 'Tieni nel progetto',
    kept: 'Tenuto nei documenti del progetto.',
    notKept: 'Non si è salvato: il progetto ha troppi documenti o le chat sono chiuse.',
    /** @param day The day, written. */
    name: (day: string) => `Telefonata ${day}`
  }
}
