import type { BillKind } from '../../bills'
import type { MorningProblem, MorningState } from '../../morning'

/** Euros of a bill and the days it covers. */
type Paid = [euros: string, days: number]

/** The morning sheet: today, what waits, what is outside. */
export const morning = {
  menu: 'Stamattina',
  loading: 'Preparo il foglio…',
  today: 'Oggi',
  waiting: 'Aspetta te',
  outside: 'Fuori',
  empty: 'Niente in programma e niente che aspetta.',
  allDay: 'Tutto il giorno',
  /** Where a line comes from. */
  calendar: 'Calendario',
  reminders: 'Promemoria',
  late: 'Promemoria in ritardo',
  documents: 'Documenti',
  automations: 'Automazioni',
  /** A run of an automation that made no answer. @param moment Day and time. */
  stopped: {
    missed: (name: string, moment: string) => `Saltata: ${name}, ${moment}`,
    failed: (name: string, moment: string) => `Non riuscita: ${name}, ${moment}`
  },
  forecast: 'Meteo, Open-Meteo',
  news: 'Notizie',
  supply: { light: 'luce', gas: 'gas' } as Record<BillKind, string>,
  /** A bill that costs more a day than the one before. */
  dearer: (supply: string, [now, days]: Paid, [before, daysBefore]: Paid) =>
    `Bolletta ${supply} più cara: ${now} per ${days} giorni, prima ${before} per ${daysBefore}`,
  /** @param rain How likely, in per cent. */
  weather: (min: number, max: number, rain: number | null) =>
    `Da ${min}° a ${max}°${rain === null ? '' : `, pioggia al ${rain}%`}`,
  /** Why something is not on the page. @param what The Calendar, the reminders, the weather… */
  states: {
    ok: () => '',
    off: (what: string) => `${what}: lettura spenta. Si accende in Impostazioni.`,
    absent: (what: string) => `${what}: qui non c’è.`,
    denied: (what: string) => `${what}: il Mac non ha dato il permesso di leggere.`,
    failed: (what: string) => `${what}: non sono riuscito a leggere.`,
    cut: (what: string) => `${what}: ce ne sono altri, qui ci sono i più vicini.`
  } as Record<MorningState, (what: string) => string>,
  write: 'Scrivi due righe',
  writing: 'Scrivo due righe…',
  byModel: 'Scritto dal modello',
  problems: {
    model: 'Le due righe le scrive solo un modello che resta su questo computer, acceso e con memoria libera.',
    busy: 'Il modello sta già rispondendo: riprova tra un momento.',
    unsure: 'Le due righe non tornavano con il foglio, quindi non le mostro.'
  } as Record<MorningProblem, string>,
  choose: 'Scegli cosa mostrare',
  place: 'Meteo di',
  placeHint: 'La tua città; vuoto, niente meteo',
  newsOn: 'Notizie del giorno',
  newsFrom: 'Da dove',
  newsOther: 'Un altro indirizzo RSS',
  newsAdd: 'Aggiungi',
  newsWrong: 'Non sembra un indirizzo.',
  /** @param name A newspaper added by hand. */
  newsRemove: (name: string) => `Togli ${name}`,
  online:
    'Per meteo e notizie Fioca va in rete: escono solo il nome della città e la richiesta a ogni giornale, come aprire il suo sito.',
  every: 'Ogni mattina a un’ora scelta: Automazioni › Il foglio del mattino.',
  onComputer: 'Il foglio del mattino si apre nella finestra di Fioca sul computer.',
  chosenInside: 'Cosa mostrare si sceglie nel foglio stesso.'
}
