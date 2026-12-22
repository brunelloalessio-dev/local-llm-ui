import { moneyText } from '../../../../shared/expenses'
import type { Quotes } from '../../../../shared/quotes'
import { useLanguage } from '../../language'

/**
 * The quotes as a table: an item for each line, a firm for each column, then the VAT and the two totals. On a phone it
 * scrolls sideways when the names are long.
 *
 * @param props.quotes the comparison
 * @returns the table
 */
export function QuotesTable({ quotes }: { quotes: Quotes }) {
  const { lingua, testi } = useLanguage()
  const words = testi.quotes
  const money = (cents: number) => moneyText(cents, lingua)
  const { firms, items } = quotes
  const cell = 'whitespace-nowrap px-0 py-1.5 pl-3 text-right align-top tabular-nums'
  const head = 'min-w-24 max-w-40 break-normal bg-transparent !px-0 py-1.5 text-left align-top font-normal'
  return (
    <div className="mt-2 overflow-x-auto">
      <table className="w-full text-code [&_td]:border-0 [&_th]:border-0">
        <thead>
          <tr className="text-xs text-white/70">
            <th scope="col" className={head}>
              {words.item}
            </th>
            {firms.map(({ name, vat, rate }, index) => (
              <th key={index} scope="col" className="bg-transparent px-0 py-1.5 pl-3 text-right align-top font-normal">
                <span className="block text-white">{name}</span>
                {words.vat[vat](rate)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {items.map(({ name, cents }, index) => (
            <tr key={index} className="border-t border-white/10">
              <th scope="row" className={head}>
                {name}
              </th>
              {cents.map((price, firm) => (
                <td key={firm} className={`${cell} ${price === null ? 'text-amber-100/80' : ''}`}>
                  {price === null ? words.missing : money(price)}
                </td>
              ))}
            </tr>
          ))}
          <tr className="border-t border-white/20 text-white/70">
            <th scope="row" className={head}>
              {words.tax}
            </th>
            {firms.map(({ tax }, index) => (
              <td key={index} className={cell}>
                {tax === null ? words.unsaid : money(tax)}
              </td>
            ))}
          </tr>
          <tr className="border-t border-white/10">
            <th scope="row" className={`${head} font-semibold`}>
              {words.total}
            </th>
            {firms.map(({ total }, index) => (
              <td key={index} className={`${cell} font-semibold`}>
                {money(total)}
              </td>
            ))}
          </tr>
          <tr className="border-t border-white/10 text-white/70">
            <th scope="row" className={head}>
              {words.written}
            </th>
            {firms.map(({ written, wrong }, index) => (
              <td key={index} className={`${cell} ${wrong ? 'text-amber-100/80' : ''}`}>
                {written === null ? words.unsaid : money(written)}
              </td>
            ))}
          </tr>
        </tbody>
      </table>
    </div>
  )
}
