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
  yes: 'sì'
}
