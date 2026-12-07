/** La richiesta del digest, e le regole di un appuntamento: quando tocca e quante volte si riprova. */

export type EsitoDigest = { giorno: string; tentativi: number; fatto: boolean; quando: number }

/** Se il computer dormiva, si recupera al risveglio, ma non oltre queste ore. */
const ENTRO = 8 * 3_600_000
const TRA_TENTATIVI = 15 * 60_000
const TENTATIVI = 3

export const ORA_VALIDA = /^([01]\d|2[0-3]):[0-5]\d$/

export function richiestaDigest(conFonti: boolean): string {
  const partenza = conFonti ? 'Parti dalle fonti del quaderno, poi cerca il resto in rete' : 'Cerca in rete'
  return `Fammi il digest delle notizie di oggi, in Italia e nel mondo. ${partenza}, leggi le pagine utili e cita le fonti.`
}

export function giornoLocale(quando = new Date()): string {
  const due = (n: number) => String(n).padStart(2, '0')
  return `${quando.getFullYear()}-${due(quando.getMonth() + 1)}-${due(quando.getDate())}`
}

export function restanoTentativi(tentativi: number): boolean {
  return tentativi < TENTATIVI
}

/** L'ora «HH:MM» nel giorno di `giorno`, secondo l'orologio del computer. */
export function orario(giorno: Date, ora: string): Date {
  const [ore, minuti] = ora.split(':').map(Number)
  const quando = new Date(giorno)
  quando.setHours(ore, minuti, 0, 0)
  return quando
}

/** Le regole di un appuntamento: entro 8 ore, una volta al giorno, tre tentativi. */
export function daFare(previsto: Date, adesso: Date, ultimo?: EsitoDigest): boolean {
  const ritardo = adesso.getTime() - previsto.getTime()
  if (ritardo < 0 || ritardo > ENTRO) return false
  if (ultimo?.giorno !== giornoLocale(previsto)) return true
  return !ultimo.fatto && restanoTentativi(ultimo.tentativi) && adesso.getTime() - ultimo.quando >= TRA_TENTATIVI
}
