/** Automations: requests that start on their own. Here: when one is due, which one, and how it reads. */

import { daFare, giornoLocale, ORA_VALIDA, orario, restanoTentativi, richiestaDigest, type EsitoDigest } from './digest'
import { MODES, type Mode } from './types'

/** A saved automation. ! The field names are stored on disk and travel over the network. */
export type Automazione = {
  id: string
  nome: string
  richiesta: string
  /** HH:MM. */
  ora: string
  /** Days of the week as in Date.getDay(): 0 is Sunday, 1 Monday. */
  giorni: number[]
  /** Project the chat is created in. Empty: outside the projects. */
  quadernoId: string
  webSearch: boolean
  mode: Mode
  attiva: boolean
  /** Since when time and days apply: an earlier appointment is not made up for. */
  dal: number
  /** `giorno` is the day of the appointment, even if it was made up for after midnight. */
  esito?: EsitoDigest
}

/** An automation that is due, with the time it was meant to start. */
export type DaEseguire = { automazione: Automazione; previsto: Date }

/** An automation before it is saved: the computer adds `dal` and `esito`. */
export type GiaPronta = Omit<Automazione, 'dal' | 'esito'>

export const MAX_AUTOMAZIONI = 20
/** The automation born from the morning digest: `digestOra` looks at this one. */
export const ID_DIGEST = 'digest'
const NOME_DIGEST = 'Digest del mattino'
const NOME_MAX = 40
const RICHIESTA_MAX = 4000

/**
 * The appointment to run now, if there is one.
 *
 * @param automazione The automation to check.
 * @param adesso Current time.
 * @returns The scheduled time still to be honoured, or null.
 */
export function appuntamento(automazione: Automazione, adesso: Date): Date | null {
  const { attiva, ora, giorni, dal, esito } = automazione
  if (!attiva || !ORA_VALIDA.test(ora)) return null
  // Yesterday is checked too: the 23:00 one can still run after midnight.
  for (const indietro of [0, 1]) {
    const giorno = new Date(adesso)
    // Go back one calendar day, not 24 hours: with daylight saving they differ.
    giorno.setDate(giorno.getDate() - indietro)
    const previsto = orario(giorno, ora)
    // Picking the time of the current minute makes it start; a past time waits for the next round.
    if (previsto.getTime() + 60_000 <= dal) continue
    if (giorni.includes(previsto.getDay()) && daFare(previsto, adesso, esito)) return previsto
  }
  return null
}

const GIORNI = ['domenica', 'lunedì', 'martedì', 'mercoledì', 'giovedì', 'venerdì', 'sabato']
/** Order in which the days are shown: the week starts on Monday. */
export const SETTIMANA = [1, 2, 3, 4, 5, 6, 0]
/**
 * Italian name of a weekday.
 *
 * @param giorno As in Date.getDay().
 */
export const nomeGiorno = (giorno: number): string => GIORNI[giorno]

/** The text with its first letter in upper case. */
const maiuscola = (testo: string): string => testo.charAt(0).toUpperCase() + testo.slice(1)

/**
 * How often an automation repeats, in Italian.
 *
 * @param giorni Weekdays as in Date.getDay().
 * @example quandoRipete([1, 2, 3, 4, 5]) // 'Dal lunedì al venerdì'
 */
export function quandoRipete(giorni: number[]): string {
  /** True if the chosen days are exactly the expected ones. */
  const sono = (...attesi: number[]) => giorni.length === attesi.length && attesi.every((giorno) => giorni.includes(giorno))
  if (giorni.length === 7) return 'Ogni giorno'
  if (sono(1, 2, 3, 4, 5)) return 'Dal lunedì al venerdì'
  if (sono(6, 0)) return 'Sabato e domenica'
  if (giorni.length === 1) return `Ogni ${GIORNI[giorni[0]]}`
  return maiuscola(
    SETTIMANA.filter((giorno) => giorni.includes(giorno))
      .map((giorno) => GIORNI[giorno].slice(0, 3))
      .join(', ')
  )
}

/**
 * When the automation runs next, in words.
 *
 * @param automazione The automation.
 * @param adesso Current time.
 * @returns 'Spenta', 'Oggi', 'Domani', a weekday name, or '' if no day is found.
 */
export function prossimaVolta(automazione: Automazione, adesso: Date): string {
  const { attiva, ora, giorni, esito } = automazione
  if (!attiva) return 'Spenta'
  if (appuntamento(automazione, adesso)) return 'Parte appena può'
  for (let avanti = 0; avanti <= 7; avanti += 1) {
    const giorno = new Date(adesso)
    giorno.setDate(giorno.getDate() + avanti)
    const previsto = orario(giorno, ora)
    if (previsto <= adesso || !giorni.includes(previsto.getDay())) continue
    // Once a day: if today's one is done, moving the time does not start another.
    if (esito?.giorno === giornoLocale(previsto) && (esito.fatto || !restanoTentativi(esito.tentativi))) continue
    return avanti === 0 ? 'Oggi' : avanti === 1 ? 'Domani' : maiuscola(GIORNI[previsto.getDay()])
  }
  return ''
}

/**
 * The line about the last automatic run: when it happened and whether it worked.
 *
 * @param automazione Only its `esito` is read.
 * @param adesso Current time, to say «oggi».
 */
export function ultimaVolta({ esito }: Automazione, adesso: Date): string {
  if (!esito) return 'Non è ancora partita da sola.'
  const quando = new Date(esito.quando)
  /** Two digits, with a leading zero. */
  const due = (n: number) => String(n).padStart(2, '0')
  const giorno =
    giornoLocale(quando) === giornoLocale(adesso) ? 'oggi' : `il ${due(quando.getDate())}/${due(quando.getMonth() + 1)}`
  const momento = `${giorno} alle ${due(quando.getHours())}:${due(quando.getMinutes())}`
  return esito.fatto ? `Ultima volta: ${momento}.` : `Provata ${momento}: non è ancora riuscita.`
}

/**
 * Only one runs at a time: the one waiting the longest, which is also the first to expire.
 *
 * @param automazioni All the automations.
 * @param adesso Current time.
 * @returns The one to start now, or null.
 */
export function prossimaDaEseguire(automazioni: Automazione[], adesso: Date): DaEseguire | null {
  let scelta: DaEseguire | null = null
  for (const automazione of automazioni) {
    const previsto = appuntamento(automazione, adesso)
    if (previsto && (!scelta || previsto < scelta.previsto)) scelta = { automazione, previsto }
  }
  return scelta
}

/**
 * The outcome to write down when a run starts: not done yet.
 *
 * @param automazione The automation starting.
 * @param previsto Its scheduled time.
 * @param adesso Current time.
 * @returns The outcome with the attempt counter raised.
 */
export function nuovoTentativo(automazione: Automazione, previsto: Date, adesso: Date): EsitoDigest {
  const giorno = giornoLocale(previsto)
  const prima = automazione.esito?.giorno === giorno ? automazione.esito.tentativi : 0
  return { giorno, tentativi: prima + 1, fatto: false, quando: adesso.getTime() }
}

/**
 * To be used when an automation is created or changed.
 * ! `dal` and `esito` are not taken from the writer: the first restarts if the automation
 * ! is new, is switched back on, or changes time or days.
 *
 * @param nuova What the user wrote.
 * @param prima The saved version, if there is one.
 * @param adesso Current time.
 * @returns The automation to store.
 */
export function daSalvare(nuova: Automazione, prima: Automazione | undefined, adesso: Date): Automazione {
  const stessoOrario =
    prima &&
    (prima.attiva || !nuova.attiva) &&
    prima.ora === nuova.ora &&
    String(prima.giorni) === String(nuova.giorni)
  return { ...nuova, dal: stessoOrario ? prima.dal : adesso.getTime(), esito: prima?.esito }
}

/**
 * Reads a stored outcome, checking its shape.
 *
 * @returns The outcome, or undefined if anything is off.
 */
function esitoLetto(value: unknown): EsitoDigest | undefined {
  if (!value || typeof value !== 'object') return undefined
  const { giorno, tentativi, fatto, quando } = value as Partial<EsitoDigest>
  if (typeof giorno !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(giorno)) return undefined
  if (!Number.isFinite(tentativi) || !Number.isFinite(quando)) return undefined
  return { giorno, tentativi: tentativi!, fatto: fatto === true, quando: quando! }
}

/**
 * Cleans an automation coming from disk or from outside. Without an id, a request,
 * a valid time and at least one day it is not an automation.
 *
 * @param value Anything.
 * @returns The automation with every field in range, or null.
 */
export function normalizzaAutomazione(value: unknown): Automazione | null {
  if (!value || typeof value !== 'object') return null
  const row = value as Partial<Record<keyof Automazione, unknown>>
  /** A trimmed string cut to `max`; '' for anything that is not text. */
  const testo = (campo: unknown, max: number) => (typeof campo === 'string' ? campo.trim().slice(0, max) : '')
  const id = testo(row.id, 80)
  const richiesta = testo(row.richiesta, RICHIESTA_MAX)
  const ora = testo(row.ora, 5)
  const scelti = Array.isArray(row.giorni) ? row.giorni : []
  const giorni = [0, 1, 2, 3, 4, 5, 6].filter((giorno) => scelti.includes(giorno))
  if (!id || !richiesta || !ORA_VALIDA.test(ora) || !giorni.length) return null
  return {
    id,
    nome: testo(row.nome, 200).replace(/\s+/g, ' ').slice(0, NOME_MAX) || 'Automazione',
    richiesta,
    ora,
    giorni,
    quadernoId: testo(row.quadernoId, 80),
    webSearch: row.webSearch !== false,
    mode: MODES.find((modo) => modo.id === row.mode)?.id ?? 'chat',
    // When in doubt it stays off: nothing must start that nobody switched on.
    attiva: row.attiva === true,
    dal: Number.isFinite(row.dal) ? (row.dal as number) : 0,
    esito: esitoLetto(row.esito)
  }
}

/**
 * Cleans a list of automations.
 *
 * @param value Anything.
 * @returns The valid ones, without repeated ids, at most `MAX_AUTOMAZIONI`.
 */
export function normalizzaAutomazioni(value: unknown): Automazione[] {
  const visti = new Set<string>()
  const automazioni: Automazione[] = []
  for (const item of Array.isArray(value) ? value : []) {
    const automazione = normalizzaAutomazione(item)
    if (!automazione || visti.has(automazione.id)) continue
    visti.add(automazione.id)
    automazioni.push(automazione)
    if (automazioni.length === MAX_AUTOMAZIONI) break
  }
  return automazioni
}

/**
 * The morning digest as the first automation, for data saved before automations existed.
 *
 * @param digestOra The old setting: a time, or empty if the digest was off.
 * @param ultimo Outcome of the last digest.
 * @param conFonti The base project has sites to read.
 */
export function automazioneDalDigest(digestOra: string, ultimo: EsitoDigest | undefined, conFonti: boolean): Automazione {
  const attiva = ORA_VALIDA.test(digestOra)
  return {
    id: ID_DIGEST,
    nome: NOME_DIGEST,
    richiesta: richiestaDigest(conFonti),
    // When off no time was saved: use the one offered today when switching it on.
    ora: attiva ? digestOra : '07:30',
    giorni: [0, 1, 2, 3, 4, 5, 6],
    quadernoId: '',
    webSearch: true,
    mode: 'digest',
    attiva,
    // Zero: today's run, if it has not happened yet, is made up for as before.
    dal: 0,
    esito: ultimo
  }
}

/**
 * `digestOra` for the Settings and for older pages: the time if the digest is on, else empty.
 */
export function oraDelDigest(automazioni: Automazione[]): string {
  const digest = automazioni.find((automazione) => automazione.id === ID_DIGEST)
  return digest?.attiva ? digest.ora : ''
}

/**
 * The proposals shown switched off in the list. The id is fixed: once saved, a proposal
 * is not offered again even if renamed, and it comes back when deleted.
 */
export const GIA_PRONTE: GiaPronta[] = [
  {
    id: 'pronta-notizie',
    nome: 'Notizie a pranzo',
    richiesta:
      'Dimmi le notizie principali di oggi, in Italia e nel mondo, in poche righe. Cerca in rete, leggi le pagine utili e cita le fonti.',
    ora: '12:30',
    giorni: [0, 1, 2, 3, 4, 5, 6],
    quadernoId: '',
    webSearch: true,
    mode: 'chat',
    attiva: false
  },
  {
    id: 'pronta-settimana',
    nome: 'La mia settimana',
    // There is no calendar yet: without the ban the model would fill the week with made-up events.
    richiesta:
      'Prepariamo la mia settimana. Parti da quello che ricordi di me e dimmi in poche righe cosa conviene tenere presente; se non ricordi niente di utile, dillo. Non hai il mio calendario: non inventare impegni, date o scadenze. Poi chiedimi quali impegni ho questa settimana.',
    ora: '07:00',
    giorni: [1],
    quadernoId: '',
    // It is about personal facts, which must not end up in a search.
    webSearch: false,
    mode: 'chat',
    attiva: false
  }
]

/** The ready-made proposals that have not been saved yet. */
export function pronteDaMostrare(automazioni: Automazione[]): GiaPronta[] {
  return GIA_PRONTE.filter((pronta) => !automazioni.some((automazione) => automazione.id === pronta.id))
}

/** The small line under a proposal: one that does not run daily says so before being switched on. */
export function rigaPronta({ giorni }: GiaPronta): string {
  return giorni.length === 7 ? 'Pronta: tocca la candela' : `Pronta · ${quandoRipete(giorni).toLocaleLowerCase('it')}`
}

/** The digest, as long as it keeps its name, keeps its usual wording. */
function digestDiSempre(automazione: Automazione): boolean {
  return automazione.id === ID_DIGEST && automazione.nome === NOME_DIGEST
}

/**
 * Title of the chat created by a run.
 *
 * @param automazione The automation that ran.
 * @param quando Day of the run.
 * @example titoloChat(automazione, new Date(2026, 11, 8)) // 'Notizie a pranzo · 08/12'
 */
export function titoloChat(automazione: Automazione, quando: Date): string {
  const [, mese, giorno] = giornoLocale(quando).split('-')
  return digestDiSempre(automazione) ? `Digest del ${giorno}/${mese}` : `${automazione.nome} · ${giorno}/${mese}`
}

/** Text of the notification saying the answer is ready. */
export function testoPronta(automazione: Automazione): string {
  return digestDiSempre(automazione) ? 'Il digest di oggi è pronto.' : `«${automazione.nome}»: la risposta è pronta.`
}
