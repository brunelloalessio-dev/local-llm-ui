import { speedChange, type WeekTimes } from '../../../../shared/usageStats'
import { useLanguage } from '../../language'

/**
 * One line under a model in «How the models are doing»: its average seconds this week and the week before,
 * with «slower» or «faster» when the change is large, to notice a computer that slows down.
 *
 * @param props.week the two averages
 * @returns the line
 */
export function WeekTimesLine({ week }: { week: WeekTimes }) {
  const t = useLanguage().testi.usage
  const change = speedChange(week)
  return (
    <span className="block">
      {t.weekOf(week.now, week.before)}
      {change && (
        <span className={change === 'slower' ? 'text-amber-100/80' : 'text-emerald-400'}>
          {' · '}
          {t[change]}
        </span>
      )}
    </span>
  )
}
