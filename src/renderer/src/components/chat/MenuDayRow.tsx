import { ChevronDown } from 'lucide-react'
import { MENU_INGREDIENTS_CHARS, RECIPE_LINE_MAX } from '../../../../shared/limits'
import type { MenuDay, MenuDish } from '../../../../shared/weekMenu'
import { useLanguage } from '../../language'

/**
 * A day of the menu: closed, the names of its dishes; open, a field for each dish and one for its ingredients.
 *
 * @param props.day the day with its dishes
 * @param props.onToggle opens or closes it
 * @param props.onChange changes a dish by its place; missing while the day is closed
 * @returns the line
 */
export function MenuDayRow({
  day: { day, dishes },
  onToggle,
  onChange
}: {
  day: MenuDay
  onToggle: () => void
  onChange?: (place: number, part: Partial<MenuDish>) => void
}) {
  const words = useLanguage().testi.menu
  const names = dishes.map(({ name }) => name.trim()).filter(Boolean)
  return (
    <li>
      <button
        type="button"
        aria-expanded={Boolean(onChange)}
        aria-label={`${words.days[day]}: ${names.join(', ') || words.nothing}`}
        onClick={onToggle}
        className="flex min-h-9 w-full items-center gap-3 py-1.5 text-left max-md:min-h-11"
      >
        <span className="w-8 shrink-0 text-xs text-white/70">{words.short[day]}</span>
        <span className="min-w-0 flex-1 break-words">{names.join(' · ') || words.nothing}</span>
        <ChevronDown size={14} aria-hidden="true" className={`shrink-0 ${onChange ? 'rotate-180' : ''}`} />
      </button>
      {onChange && (
        <div className="space-y-3 pb-3 md:pl-11">
          {dishes.map(({ name, ingredients }, place) => (
            <div key={place} className="space-y-1">
              <input
                className="field w-full"
                aria-label={words.dish(place)}
                maxLength={RECIPE_LINE_MAX}
                value={name}
                onChange={(event) => onChange(place, { name: event.target.value })}
              />
              <textarea
                className="field w-full resize-y"
                aria-label={`${words.ingredients}: ${name}`}
                placeholder={words.ingredients}
                rows={Math.min(8, Math.max(2, ingredients.length))}
                maxLength={MENU_INGREDIENTS_CHARS}
                value={ingredients.join('\n')}
                onChange={(event) => onChange(place, { ingredients: event.target.value.split('\n') })}
              />
            </div>
          ))}
        </div>
      )}
    </li>
  )
}
