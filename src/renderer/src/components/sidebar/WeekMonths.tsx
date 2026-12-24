import { useMemo, useState } from 'react'
import type { ListedDeadline } from '../../../../shared/deadlines'
import type { Source } from '../../../../shared/dossier'
import { comingMonths, type TimelineProject } from '../../../../shared/timeline'
import { useSheetData } from '../../app/sheetState'
import { useLanguage } from '../../language'
import { TimelineMonths } from '../common/TimelineMonths'
import { ProjectDocumentViewer } from '../viewer/ProjectDocumentViewer'

/**
 * «I prossimi mesi» under the days of the week: a button that opens the row of months of all the projects together,
 * with the deadlines of their documents and the events added from their chats.
 *
 * @param props.deadlines what `useDeadlines` read, null while it is read and on another device, where they do not go
 * @returns the button and the row, or nothing when nothing comes in twelve months
 */
export function WeekMonths({ deadlines }: { deadlines: ListedDeadline[] | null }) {
  const words = useLanguage().testi.week.months
  const { state, settings } = useSheetData()
  const [now] = useState(() => new Date())
  const [open, setOpen] = useState(false)
  const [viewed, setViewed] = useState<{ source: Source; project: TimelineProject } | null>(null)
  const months = useMemo(
    () => (deadlines ? comingMonths({ deadlines, chats: state.conversations, projects: settings.quaderni }, now) : []),
    [deadlines, state.conversations, settings.quaderni, now]
  )
  if (!months.length) return null
  return (
    <section aria-label={words.title}>
      <button type="button" className="btn btn-outline" aria-expanded={open} onClick={() => setOpen(!open)}>
        {words.title}
      </button>
      {open && (
        <>
          <p className="mt-2 text-xs text-white/70">{words.note}</p>
          <TimelineMonths
            months={months}
            now={now}
            onOpen={(source, project) => project && setViewed({ source, project })}
          />
        </>
      )}
      {viewed && (
        <ProjectDocumentViewer
          place={{ projectId: viewed.project.id, name: viewed.source.document, page: viewed.source.page }}
          onClose={() => setViewed(null)}
        />
      )}
    </section>
  )
}
