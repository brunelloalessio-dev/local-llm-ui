import { unitPrice, type BillGroup } from '../../../../shared/billsCompare'
import { moneyText } from '../../../../shared/expenses'
import { useLanguage } from '../../language'
import { BillFigure } from './BillFigure'

/**
 * One bill of the card: its period and total, and under them what was used, the price of a unit and the fixed part.
 * What the bill does not say is said, never guessed.
 *
 * @param props.bill the bill
 * @returns the line of the list
 */
export function BillRow({ bill }: { bill: BillGroup['bills'][number] }) {
  const { lingua, testi } = useLanguage()
  const words = testi.bills
  const locale = testi.recurring.locale
  const day = (key: string) =>
    new Date(`${key}T00:00:00Z`).toLocaleDateString(locale, {
      day: '2-digit',
      month: '2-digit',
      year: '2-digit',
      timeZone: 'UTC'
    })
  const price = unitPrice(bill)
  const { period, use, total, fixed } = bill
  return (
    <li className="py-2">
      <span className="flex items-baseline justify-between gap-3">
        <span className="min-w-0">
          {period ? <BillFigure text={`${day(period.from)} – ${day(period.to)}`} page={period.page} /> : words.noPeriod}
        </span>
        <span className="shrink-0">
          {total ? (
            <BillFigure text={`${moneyText(total.cents, lingua)} €`} page={total.page} />
          ) : (
            <span className="text-xs text-white/70">{words.noTotal}</span>
          )}
        </span>
      </span>
      <span className="block text-xs text-white/70">
        {use ? <BillFigure text={`${use.amount.toLocaleString(locale)} ${use.unit}`} page={use.page} /> : words.noUse}
        {price !== null && (
          <span className="tabular-nums">
            {` · ${price.toLocaleString(locale, { minimumFractionDigits: 3, maximumFractionDigits: 3 })} €/${use?.unit}`}
          </span>
        )}
        {' · '}
        {fixed ? <BillFigure text={words.fixed(moneyText(fixed.cents, lingua))} page={fixed.page} /> : words.noFixed}
      </span>
      {bill.settled && <span className="block text-xs text-amber-100/80">{words.settled}</span>}
    </li>
  )
}
