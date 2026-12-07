/** Le automazioni: richieste che partono da sole. Qui quando tocca, quale, e come si presenta. */

import { daFare, giornoLocale, ORA_VALIDA, orario, restanoTentativi, richiestaDigest, type EsitoDigest } from './digest'
import { MODES, type Mode } from './types'

export type Automazione = {
  id: string
  nome: string
  richiesta: string
  /** HH:MM. */
  ora: string
  /** Giorni della settimana come in Date.getDay(): 0 è domenica, 1 lunedì. */
  giorni: number[]
  /** Progetto in cui nasce la chat. Vuoto: fuori dai progetti. */
  quadernoId: string
  webSearch: boolean
  mode: Mode
  attiva: boolean
  /** Da quando valgono ora e giorni: un appuntamento di prima non si recupera. */
  dal: number
  /** `giorno` è quello dell'appuntamento, anche se è stato recuperato dopo mezzanotte. */
  esito?: EsitoDigest
}

export type DaEseguire = { automazione: Automazione; previsto: Date }

/** Un'automazione prima che sia salvata: `dal` ed `esito` li mette il computer. */
export type GiaPronta = Omit<Automazione, 'dal' | 'esito'>

export const MAX_AUTOMAZIONI = 20
/** L'automazione nata dal digest del mattino: `digestOra` e «Digest di oggi» guardano questa. */
export const ID_DIGEST = 'digest'
const NOME_DIGEST = 'Digest del mattino'
const NOME_MAX = 40
const RICHIESTA_MAX = 4000

/** L'appuntamento da eseguire adesso, se ce n'è uno. */
export function appuntamento(automazione: Automazione, adesso: Date): Date | null {
  const { attiva, ora, giorni, dal, esito } = automazione
  if (!attiva || !ORA_VALIDA.test(ora)) return null
  // Si guarda anche ieri: quello delle 23:00 si recupera dopo mezzanotte.
  for (const indietro of [0, 1]) {
    const giorno = new Date(adesso)
    // Si torna indietro di un giorno di calendario, non di 24 ore: con l'ora legale non è lo stesso.
    giorno.setDate(giorno.getDate() - indietro)
    const previsto = orario(giorno, ora)
    // Chi sceglie l'ora di questo minuto la vede partire; un'ora già passata aspetta la prossima volta.
    if (previsto.getTime() + 60_000 <= dal) continue
    if (giorni.includes(previsto.getDay()) && daFare(previsto, adesso, esito)) return previsto
  }
  return null
}

const GIORNI = ['domenica', 'lunedì', 'martedì', 'mercoledì', 'giovedì', 'venerdì', 'sabato']
/** Come si mostrano: la settimana comincia di lunedì. */
export const SETTIMANA = [1, 2, 3, 4, 5, 6, 0]
export const nomeGiorno = (giorno: number): string => GIORNI[giorno]

const maiuscola = (testo: string): string => testo.charAt(0).toUpperCase() + testo.slice(1)

export function quandoRipete(giorni: number[]): string {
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

/** Quando tocca la prossima volta, in parole. */
export function prossimaVolta(automazione: Automazione, adesso: Date): string {
  const { attiva, ora, giorni, esito } = automazione
  if (!attiva) return 'Spenta'
  if (appuntamento(automazione, adesso)) return 'Parte appena può'
  for (let avanti = 0; avanti <= 7; avanti += 1) {
    const giorno = new Date(adesso)
    giorno.setDate(giorno.getDate() + avanti)
    const previsto = orario(giorno, ora)
    if (previsto <= adesso || !giorni.includes(previsto.getDay())) continue
    // Una volta al giorno: se quella di oggi è già andata, spostando l'ora non ne parte un'altra.
    if (esito?.giorno === giornoLocale(previsto) && (esito.fatto || !restanoTentativi(esito.tentativi))) continue
    return avanti === 0 ? 'Oggi' : avanti === 1 ? 'Domani' : maiuscola(GIORNI[previsto.getDay()])
  }
  return ''
}

export function ultimaVolta({ esito }: Automazione, adesso: Date): string {
  if (!esito) return 'Non è ancora partita da sola.'
  const quando = new Date(esito.quando)
  const due = (n: number) => String(n).padStart(2, '0')
  const giorno =
    giornoLocale(quando) === giornoLocale(adesso) ? 'oggi' : `il ${due(quando.getDate())}/${due(quando.getMonth() + 1)}`
  const momento = `${giorno} alle ${due(quando.getHours())}:${due(quando.getMinutes())}`
  return esito.fatto ? `Ultima volta: ${momento}.` : `Provata ${momento}: non è ancora riuscita.`
}

/** Se ne esegue una per volta: prima quella che aspetta da più tempo, che è anche la prima a scadere. */
export function prossimaDaEseguire(automazioni: Automazione[], adesso: Date): DaEseguire | null {
  let scelta: DaEseguire | null = null
  for (const automazione of automazioni) {
    const previsto = appuntamento(automazione, adesso)
    if (previsto && (!scelta || previsto < scelta.previsto)) scelta = { automazione, previsto }
  }
  return scelta
}

/** L'esito da segnare quando si comincia: non è ancora fatto. */
export function nuovoTentativo(automazione: Automazione, previsto: Date, adesso: Date): EsitoDigest {
  const giorno = giornoLocale(previsto)
  const prima = automazione.esito?.giorno === giorno ? automazione.esito.tentativi : 0
  return { giorno, tentativi: prima + 1, fatto: false, quando: adesso.getTime() }
}

/**
 * Da usare quando si crea o si cambia. `dal` ed `esito` non si prendono da chi scrive:
 * il primo riparte se l'automazione è nuova, si riaccende o cambia ora o giorni.
 */
export function daSalvare(nuova: Automazione, prima: Automazione | undefined, adesso: Date): Automazione {
  const stessoOrario =
    prima &&
    (prima.attiva || !nuova.attiva) &&
    prima.ora === nuova.ora &&
    String(prima.giorni) === String(nuova.giorni)
  return { ...nuova, dal: stessoOrario ? prima.dal : adesso.getTime(), esito: prima?.esito }
}

function esitoLetto(value: unknown): EsitoDigest | undefined {
  if (!value || typeof value !== 'object') return undefined
  const { giorno, tentativi, fatto, quando } = value as Partial<EsitoDigest>
  if (typeof giorno !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(giorno)) return undefined
  if (!Number.isFinite(tentativi) || !Number.isFinite(quando)) return undefined
  return { giorno, tentativi: tentativi!, fatto: fatto === true, quando: quando! }
}

/** Dal disco o da fuori. Senza id, richiesta, ora o almeno un giorno non è un'automazione. */
export function normalizzaAutomazione(value: unknown): Automazione | null {
  if (!value || typeof value !== 'object') return null
  const row = value as Partial<Record<keyof Automazione, unknown>>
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
    // Nel dubbio resta spenta: non deve partire niente che nessuno ha acceso.
    attiva: row.attiva === true,
    dal: Number.isFinite(row.dal) ? (row.dal as number) : 0,
    esito: esitoLetto(row.esito)
  }
}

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

/** Il digest del mattino come prima automazione. `conFonti`: il quaderno base ha dei siti da leggere. */
export function automazioneDalDigest(digestOra: string, ultimo: EsitoDigest | undefined, conFonti: boolean): Automazione {
  const attiva = ORA_VALIDA.test(digestOra)
  return {
    id: ID_DIGEST,
    nome: NOME_DIGEST,
    richiesta: richiestaDigest(conFonti),
    // Da spento l'ora non è salvata: vale quella che oggi si propone accendendolo.
    ora: attiva ? digestOra : '07:30',
    giorni: [0, 1, 2, 3, 4, 5, 6],
    quadernoId: '',
    webSearch: true,
    mode: 'digest',
    attiva,
    // Zero: quello di oggi, se non è ancora partito, si recupera come prima.
    dal: 0,
    esito: ultimo
  }
}

/** `digestOra` per le Impostazioni e per le pagine più vecchie: l'ora se il digest è acceso, se no vuoto. */
export function oraDelDigest(automazioni: Automazione[]): string {
  const digest = automazioni.find((automazione) => automazione.id === ID_DIGEST)
  return digest?.attiva ? digest.ora : ''
}

/**
 * Le proposte che si vedono spente nell'elenco. L'id è fisso: salvata, la proposta non si ripete
 * anche se cambia nome, e torna quando la si elimina.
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
    // Il calendario non c'è ancora: senza il divieto il modello riempirebbe la settimana di impegni finti.
    richiesta:
      'Prepariamo la mia settimana. Parti da quello che ricordi di me e dimmi in poche righe cosa conviene tenere presente; se non ricordi niente di utile, dillo. Non hai il mio calendario: non inventare impegni, date o scadenze. Poi chiedimi quali impegni ho questa settimana.',
    ora: '07:00',
    giorni: [1],
    quadernoId: '',
    // Parla di fatti personali, che non devono finire in una ricerca.
    webSearch: false,
    mode: 'chat',
    attiva: false
  }
]

export function pronteDaMostrare(automazioni: Automazione[]): GiaPronta[] {
  return GIA_PRONTE.filter((pronta) => !automazioni.some((automazione) => automazione.id === pronta.id))
}

/** La riga piccola: chi non parte ogni giorno lo dice prima di essere accesa. */
export function rigaPronta({ giorni }: GiaPronta): string {
  return giorni.length === 7 ? 'Pronta: tocca la candela' : `Pronta · ${quandoRipete(giorni).toLocaleLowerCase('it')}`
}

/** Il digest, finché ha il suo nome, tiene le parole di sempre. */
function digestDiSempre(automazione: Automazione): boolean {
  return automazione.id === ID_DIGEST && automazione.nome === NOME_DIGEST
}

export function titoloChat(automazione: Automazione, quando: Date): string {
  const [, mese, giorno] = giornoLocale(quando).split('-')
  return digestDiSempre(automazione) ? `Digest del ${giorno}/${mese}` : `${automazione.nome} · ${giorno}/${mese}`
}

export function testoPronta(automazione: Automazione): string {
  return digestDiSempre(automazione) ? 'Il digest di oggi è pronto.' : `«${automazione.nome}»: la risposta è pronta.`
}
