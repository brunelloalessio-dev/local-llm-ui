import { dayWords, daysTo } from '../../../../shared/deadlines'
import { eurosText } from '../../../../shared/expenses'
import { useLanguage } from '../../language'
import { DossierSection } from './DossierSection'
import { DossierSource } from './DossierSource'
import { useDossierView } from './dossierView'

/**
 * What was spent, from the latest, each with its document. No props.
 *
 * @returns the section, or nothing without sums
 */
export function DossierSums() {
  const { lingua, testi } = useLanguage()
  const words = testi.dossier
  const { dossier, now } = useDossierView()
  if (!dossier.sums.length) return null
  return (
    <DossierSection title={words.sums}>
      {dossier.sums.map((sum, index) => (
        <li key={index} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2">
          <span className="min-w-0 flex-1">
            {sum.what || sum.document}
            <span className="block text-xs text-white/70">
              {[
                sum.day ? dayWords(sum.day, testi.week.deadlines.locale, now) : words.noDay,
                sum.day && daysTo(sum.day, now) > 0 && words.toPay
              ]
                .filter(Boolean)
                .join(' · ')}
            </span>
          </span>
          <span className="tabular-nums">{eurosText(sum.cents, lingua)}</span>
          <span className="min-w-0 max-w-[45%]">
            <DossierSource source={sum} />
          </span>
        </li>
      ))}
      <li className="py-2 text-xs text-white/70">{words.note}</li>
    </DossierSection>
  )
}
