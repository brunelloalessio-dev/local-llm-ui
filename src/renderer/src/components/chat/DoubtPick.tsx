import { useLanguage } from '../../language'

/**
 * Under a number in amber (proposal A of 23/12/2026): what each of the two readings says. A tap on the right one settles
 * it, and the number goes back to its colour.
 *
 * @param props.values what was read, as it is written on screen: two values, or one when only one side read it
 * @param props.onPick called with the place of the one tapped
 * @returns the question and its buttons
 */
export function DoubtPick({ values, onPick }: { values: string[]; onPick: (index: number) => void }) {
  const words = useLanguage().testi.paper
  return (
    <div className="mt-1 space-y-2" role="group" aria-label={values.length > 1 ? words.twoWays : words.once}>
      <p className="text-xs text-amber-100/80">{values.length > 1 ? words.twoWays : words.once}</p>
      <div className="flex flex-wrap gap-2">
        {values.map((value, index) => (
          <button
            key={value}
            type="button"
            aria-label={words.right(value)}
            className="btn btn-outline tabular-nums"
            onClick={() => onPick(index)}
          >
            {value}
          </button>
        ))}
      </div>
    </div>
  )
}
