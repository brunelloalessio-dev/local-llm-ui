/** The digest request, and the rules of an appointment: when it is due and how often it is retried. */

/** The last run of an appointment: its day, the attempts, whether it worked and when. */
export type EsitoDigest = { giorno: string; tentativi: number; fatto: boolean; quando: number }

/** If the computer was asleep, the run happens on wake-up, but no later than this. */
const ENTRO = 8 * 3_600_000
/** Minimum wait before trying again. */
const TRA_TENTATIVI = 15 * 60_000
const TENTATIVI = 3

/** A time written as HH:MM, 24 hours. */
export const ORA_VALIDA = /^([01]\d|2[0-3]):[0-5]\d$/

/**
 * The request sent to the model for the digest.
 *
 * @param conFonti The project has sites to start from.
 */
export function richiestaDigest(conFonti: boolean): string {
  const partenza = conFonti ? 'Parti dalle fonti del quaderno, poi cerca il resto in rete' : 'Cerca in rete'
  return `Fammi il digest delle notizie di oggi, in Italia e nel mondo. ${partenza}, leggi le pagine utili e cita le fonti.`
}

/**
 * The date in the computer's time zone.
 *
 * @example giornoLocale(new Date(2026, 11, 8)) // '2026-12-08'
 */
export function giornoLocale(quando = new Date()): string {
  /** Two digits, with a leading zero. */
  const due = (n: number) => String(n).padStart(2, '0')
  return `${quando.getFullYear()}-${due(quando.getMonth() + 1)}-${due(quando.getDate())}`
}

/** True if one more attempt is allowed today. */
export function restanoTentativi(tentativi: number): boolean {
  return tentativi < TENTATIVI
}

/**
 * The «HH:MM» time on the day of `giorno`, by the computer's clock.
 *
 * @param giorno Any moment of the wanted day; not changed.
 * @param ora HH:MM.
 */
export function orario(giorno: Date, ora: string): Date {
  const [ore, minuti] = ora.split(':').map(Number)
  const quando = new Date(giorno)
  quando.setHours(ore, minuti, 0, 0)
  return quando
}

/**
 * The rules of an appointment: within 8 hours, once a day, three attempts.
 *
 * @param previsto Scheduled time.
 * @param adesso Current time.
 * @param ultimo Outcome of the last run, if any.
 * @returns True if it must start now.
 */
export function daFare(previsto: Date, adesso: Date, ultimo?: EsitoDigest): boolean {
  const ritardo = adesso.getTime() - previsto.getTime()
  if (ritardo < 0 || ritardo > ENTRO) return false
  if (ultimo?.giorno !== giornoLocale(previsto)) return true
  return !ultimo.fatto && restanoTentativi(ultimo.tentativi) && adesso.getTime() - ultimo.quando >= TRA_TENTATIVI
}
