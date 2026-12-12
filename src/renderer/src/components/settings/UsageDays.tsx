import { useLanguage } from '../../language'

/**
 * A row of thin bars, one per day, as tall as the answers of that day. Meant to show the rhythm, not exact numbers.
 *
 * @param props.perDay answers per day, the oldest first
 * @returns the bars with the busiest day written under them, or nothing when there are no answers
 */
export function UsageDays({ perDay }: { perDay: number[] }) {
  const t = useLanguage().testi.usage
  const top = Math.max(0, ...perDay)
  if (top === 0) return null
  return (
    <div className="mb-2">
      <div className="flex h-10 items-end gap-0.5" aria-hidden>
        {perDay.map((count, index) => (
          <span
            key={index}
            style={{ height: `${Math.max(count ? 8 : 2, Math.round((count / top) * 100))}%` }}
            className={`flex-1 rounded-sm ${count ? 'bg-white/70' : 'bg-white/10'}`}
          />
        ))}
      </div>
      <p className="mt-1 text-xs text-white/50">{t.busiestDay(top)}</p>
    </div>
  )
}
