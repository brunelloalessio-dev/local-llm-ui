import { dayWords, daysTo } from '../../../../shared/deadlines'
import { eurosText } from '../../../../shared/expenses'
import { DEADLINE_SOON_DAYS } from '../../../../shared/limits'
import { useLanguage } from '../../language'
import { DossierSource } from './DossierSource'
import { DossierTile } from './DossierTile'
import { useDossierView } from './dossierView'
import { useDayName } from './useDayName'

/**
 * The answers one opens a dossier for (proposal A of 23/12/2026): until when the insurance is good, how much was spent
 * this year, what comes next. No props.
 *
 * @returns the boxes, or nothing when none has an answer
 */
export function DossierTop() {
  const { lingua, testi } = useLanguage()
  const words = testi.dossier
  const { dossier, now } = useDossierView()
  const nameOf = useDayName()
  const { cover, next, spent, before } = dossier
  // Short months: three boxes side by side leave room for little else.
  const say = (day: string) => dayWords(day, testi.week.deadlines.locale, now, 'short')
  const soon = (day: string) => daysTo(day, now) <= DEADLINE_SOON_DAYS
  if (!cover && !next && !dossier.sums.length) return null
  return (
    <div className="grid gap-2 sm:grid-cols-3">
      {cover && (
        <DossierTile
          label={(daysTo(cover.day, now) < 0 ? words.untilPast : words.until)(words.covers[cover.of])}
          value={{ text: say(cover.day), soon: soon(cover.day) }}
        >
          <DossierSource source={cover} />
        </DossierTile>
      )}
      {dossier.sums.length > 0 && (
        <DossierTile label={words.spent(spent.year)} value={{ text: eurosText(spent.cents, lingua) }}>
          {spent.documents.length === 1 && !spent.undated ? (
            <DossierSource source={{ document: spent.documents[0], page: null }} />
          ) : (
            <p className="text-xs text-white/70">
              {[
                spent.documents.length > 0 && words.count(spent.documents.length),
                spent.undated > 0 && words.undated(spent.undated),
                before && words.before(before.year, eurosText(before.cents, lingua))
              ]
                .filter(Boolean)
                .join(' · ')}
            </p>
          )}
        </DossierTile>
      )}
      {next && (
        <DossierTile label={words.next} value={{ text: say(next.day), soon: soon(next.day) }}>
          <p className="mb-1 line-clamp-2 break-words text-sm">{nameOf(next)}</p>
          <DossierSource source={next} />
        </DossierTile>
      )}
    </div>
  )
}
