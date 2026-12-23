import type { BillKind } from '../../bills'
import type { BillCause } from '../../billsCompare'

const CAUSES: Record<BillCause, string> = { price: 'il prezzo', use: 'il consumo', fixed: 'la quota fissa', same: '' }

/** The card that puts the bills of light and gas side by side. */
export const bills = {
  title: 'Bollette a confronto',
  /** @param count How many bills were read. */
  compared: (count: number) => `Ho letto e confrontato ${count} bollette`,
  count: (count: number) => (count === 1 ? '1 bolletta' : `${count} bollette`),
  kinds: { light: 'Luce', gas: 'Gas' } as Record<BillKind, string>,
  /** @param up True when a day costs more. */
  verdict: (cause: BillCause, up: boolean) =>
    cause === 'same'
      ? 'Costa come prima'
      : `È ${up ? 'salit' : 'sces'}${cause === 'fixed' ? 'a' : 'o'} soprattutto ${CAUSES[cause]}`,
  /** @param amount Euros of a day, without a sign. */
  perDay: (amount: string, up: boolean) => `${amount} € al giorno in ${up ? 'più' : 'meno'}`,
  against: { year: 'rispetto a un anno prima', before: 'rispetto alla bolletta prima' },
  parts: (price: string, use: string, fixed: string) => `Prezzo ${price}, consumo ${use}, quota fissa ${fixed}.`,
  alone: 'Servono due bollette complete per dire cosa è cambiato.',
  settled: 'Con conguaglio: fuori dal confronto',
  /** What the next twelve months should cost. */
  year: {
    title: 'Prossimi 12 mesi',
    /** @param euros Rounded, already written. */
    about: (euros: string) => `circa ${euros} €`,
    /** @param months How many months of bills are missing. */
    missing: (months: number) =>
      months === 1 ? 'Serve un altro mese di bollette' : `Servono altri ${months} mesi di bollette`,
    /** @param day The end of the last bill. */
    old: (day: string) => `L’ultima bolletta è del ${day}: troppo vecchia`,
    mixed: 'Due forniture insieme: niente stima',
    /** @param count How many bills it comes from. */
    from: (count: number, from: string, to: string) =>
      `I consumi di ${count} ${count === 1 ? 'bolletta' : 'bollette'}, dal ${from} al ${to}, al prezzo dell’ultima.`
  },
  noPeriod: 'Periodo non trovato',
  noUse: 'consumo non trovato',
  noTotal: 'totale non trovato',
  noFixed: 'quota fissa non trovata',
  /** @param amount Euros of the fixed part. */
  fixed: (amount: string) => `fissa ${amount} €`,
  /** @param figure The figure. @param document Where it is. */
  openAt: (figure: string, document: string) => `${figure}: apri ${document}`,
  note: 'Euro per unità = totale ÷ consumo. Il confronto è al giorno: il prezzo è (totale − quota fissa) ÷ consumo.',
  head: [
    'Fornitura',
    'Ditta',
    'Dal',
    'Al',
    'Consumo',
    'Unità',
    'Totale €',
    '€ per unità',
    'Quota fissa €',
    'Conguaglio',
    'Documento'
  ],
  yes: 'sì',
  write: (supply: string) => `Scrivi al fornitore (${supply.toLowerCase()})`,
  /** The letter to the firm, written from the figures of the card. */
  letter: {
    hello: 'Buongiorno,',
    subject: (kind: BillKind, code: string) =>
      `Bolletta ${kind === 'gas' ? 'del gas' : 'della luce'}${code ? ` (${code})` : ''}: richiesta di chiarimenti`,
    account: (what: 'client' | 'contract' | 'pod' | 'pdr', code: string) =>
      `${{ client: 'codice cliente', contract: 'numero di contratto', pod: 'POD', pdr: 'PDR' }[what]} ${code}`,
    supply: (kind: BillKind, account: string) =>
      `scrivo per la fornitura ${kind === 'gas' ? 'di gas' : 'di energia elettrica'}${account ? `, ${account}` : ''}.`,
    period: (from: string, to: string) => ` del periodo dal ${from} al ${to}`,
    bill: (period: string, total: string, use: string) =>
      `La bolletta${period} è di ${total} €${use ? `, con un consumo di ${use}` : ''}.`,
    moved: (amount: string, up: boolean, against: 'year' | 'before') =>
      `Rispetto ${against === 'year' ? 'a un anno prima' : 'alla bolletta precedente'} il costo è ${up ? 'salito' : 'sceso'} di ${amount} € al giorno.`,
    ask: 'Vi chiedo di spiegarmi come è calcolata e quali condizioni economiche sono applicate al mio contratto.',
    closing: 'Cordiali saluti'
  }
}
