import { useLanguage } from '../../language'
import { TimelineMonths } from '../common/TimelineMonths'
import { useDossierView } from './dossierView'

/**
 * The deadlines, the events and the documents of a project on a row of twelve months. No props.
 *
 * @returns the section, or nothing when every month is empty
 */
export function DossierTimeline() {
  const { title } = useLanguage().testi.dossier.timeline
  const { timeline, now, open } = useDossierView()
  if (!timeline.length) return null
  return (
    <section aria-label={title}>
      <h3 className="text-ui font-semibold">{title}</h3>
      <TimelineMonths months={timeline} now={now} onOpen={open} />
    </section>
  )
}
