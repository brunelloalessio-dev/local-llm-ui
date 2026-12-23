import { dayWords, daysTo } from '../../../../shared/deadlines'
import { useLanguage } from '../../language'
import { DossierSection } from './DossierSection'
import { DossierSource } from './DossierSource'
import { useDossierView } from './dossierView'
import { useDayName } from './useDayName'

/**
 * The days of a dossier: those to come first, then those past. No props.
 *
 * @returns the section, or nothing without days
 */
export function DossierDays() {
  const { dossier: words, week } = useLanguage().testi
  const { dossier, now } = useDossierView()
  const nameOf = useDayName()
  if (!dossier.days.length) return null
  return (
    <DossierSection title={words.days}>
      {dossier.days.map((day, index) => {
        const left = daysTo(day.day, now)
        return (
          <li key={index} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2">
            <span className="min-w-0 flex-1">
              {nameOf(day)}
              <span className="block text-xs text-white/70">
                {dayWords(day.day, week.deadlines.locale, now)} · {left < 0 ? words.past : week.deadlines.inDays(left)}
              </span>
            </span>
            <span className="min-w-0 max-w-[50%]">
              <DossierSource source={day} />
            </span>
          </li>
        )
      })}
    </DossierSection>
  )
}
