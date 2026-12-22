import { Minus, Plus } from 'lucide-react'
import { RECIPE_PEOPLE_MAX } from '../../../../shared/limits'
import { useLanguage } from '../../language'
import { Hint } from '../common/Hint'

/**
 * For how many people a recipe is made, with a button to have fewer and one to have more.
 *
 * @param props.people the number now
 * @param props.counted false when the recipe does not say for how many: then it is how many times the amounts
 * @param props.onChange takes the new number
 * @returns the two buttons around the number
 */
export function RecipePeople({
  people,
  counted,
  onChange
}: {
  people: number
  counted: boolean
  onChange: (people: number) => void
}) {
  const words = useLanguage().testi.recipe
  /** One of the two buttons. */
  const step = (by: 1 | -1, name: string) => (
    <Hint text={name}>
      <button
        type="button"
        className="btn-icon"
        aria-label={name}
        disabled={by < 0 ? people <= 1 : people >= RECIPE_PEOPLE_MAX}
        onClick={() => onChange(people + by)}
      >
        {by < 0 ? <Minus size={16} /> : <Plus size={16} />}
      </button>
    </Hint>
  )
  return (
    <div className="flex items-center gap-1 text-sm tabular-nums">
      {step(-1, words.fewer)}
      <span aria-live="polite">{counted ? words.people(people) : words.times(people)}</span>
      {step(1, words.more)}
    </div>
  )
}
