import { useLanguage } from '../../language'
import { ChoiceNameContext } from '../common/choiceName'
import { Select } from '../common/Select'
import { useFilling } from './useFillTemplate'

/** The menu entry of a text that is the same for every letter, and of a field left as it is. */
const SAME = 'same'
const NONE = 'none'

/**
 * Each field of the Word file and the column it is filled from. One without a column is in amber.
 *
 * @returns the rows, with how many letters come out and which rows of the sheet have a hole
 */
export function FillFields() {
  const words = useLanguage().testi.fill
  const { word, sheet, plan, holes, setSource } = useFilling()
  if (!word || !sheet) return null
  const options: [string, string][] = [
    [NONE, words.none],
    ...sheet.columns.map((column, index): [string, string] => [String(index), column]),
    [SAME, words.same]
  ]
  const numbers = holes.map((row) => sheet.numbers[row])
  const list = numbers.slice(0, 8).join(', ') + (numbers.length > 8 ? '…' : '')
  return (
    <div className="space-y-2">
      <div className="flex text-xs text-white/70">
        <span className="flex-1">{words.inWord}</span>
        <span className="flex-1">{words.inSheet}</span>
      </div>
      {word.fields.map((field, index) => {
        const source = plan.sources[index] ?? null
        const value = !source ? NONE : 'column' in source ? String(source.column) : SAME
        return (
          <div key={field} className="flex flex-wrap items-center gap-2">
            <span className={`min-w-0 flex-1 truncate ${source ? '' : 'text-amber-100/80'}`}>[{field}]</span>
            <span className="min-w-0 flex-1">
              <ChoiceNameContext.Provider value={{ label: words.choose(field), wide: true }}>
                <Select
                  value={value}
                  options={options}
                  onChange={(id) =>
                    setSource(index, id === NONE ? null : id === SAME ? { text: '' } : { column: Number(id) })
                  }
                />
              </ChoiceNameContext.Provider>
            </span>
            {source && 'text' in source && (
              <input
                value={source.text}
                onChange={(event) => setSource(index, { text: event.target.value })}
                placeholder={words.sameText(field)}
                aria-label={words.sameText(field)}
                className="field w-full"
              />
            )}
          </div>
        )
      })}
      <p>
        {words.rows(sheet.rows)}
        {holes.length > 0 && <span className="text-amber-100/80"> · {words.holes(holes.length, list)}</span>}
      </p>
      {sheet.hidden > 0 && <p className="text-xs text-white/70">{words.hidden(sheet.hidden)}</p>}
      {holes.length > 0 && !plan.skip && <p className="text-xs text-white/70">{words.holesNote}</p>}
      {plan.sources.includes(null) && <p className="text-xs text-white/70">{words.unpaired}</p>}
    </div>
  )
}
