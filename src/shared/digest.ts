/** Il digest di oggi: la richiesta, e quando tocca prepararlo da solo. */

export type EsitoDigest = { giorno: string; tentativi: number; fatto: boolean; quando: number }

/** Se il Mac dormiva, il digest si prepara al risveglio, ma non oltre queste ore. */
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

/** Le regole di un appuntamento, le stesse per il digest e per le automazioni. */
export function daFare(previsto: Date, adesso: Date, ultimo?: EsitoDigest): boolean {
  const ritardo = adesso.getTime() - previsto.getTime()
  if (ritardo < 0 || ritardo > ENTRO) return false
  if (ultimo?.giorno !== giornoLocale(previsto)) return true
  return !ultimo.fatto && restanoTentativi(ultimo.tentativi) && adesso.getTime() - ultimo.quando >= TRA_TENTATIVI
}

export function digestDaFare(ora: string, adesso: Date, ultimo?: EsitoDigest): boolean {
  return ORA_VALIDA.test(ora) && daFare(orario(adesso, ora), adesso, ultimo)
}
