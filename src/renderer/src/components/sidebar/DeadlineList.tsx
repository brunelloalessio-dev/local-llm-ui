import { useState } from 'react'
import type { ListedDeadline } from '../../../../shared/deadlines'
import { useLanguage } from '../../language'
import { ProjectDocumentViewer } from '../viewer/ProjectDocumentViewer'
import { DeadlineRow } from './DeadlineRow'
import { useDeadlines } from './useDeadlines'

/**
 * Under the days of the week, the deadlines found in the documents of every project (proposal A of 22/12/2026):
 * each opens its document, can be taken away, or proposes a reminder. No props. From another device, only where to
 * look: like the documents, the deadlines stay in the window.
 *
 * @returns the section
 */
export function DeadlineList() {
  const words = useLanguage().testi.week.deadlines
  const { found, removed, hide } = useDeadlines()
  const [opened, setOpened] = useState<ListedDeadline | null>(null)
  if (!window.lume.deadlines) return <p className="border-t border-white/10 pt-3 text-white/70">{words.onComputer}</p>
  if (!found) return null
  return (
    <section className="border-t border-white/10 pt-3" aria-label={words.title}>
      <h3 className="text-ui font-semibold">{words.title}</h3>
      <p className="text-xs text-white/70">{found.items.length ? words.note : words.none}</p>
      {removed && (
        <p className="mt-2 flex flex-wrap items-center gap-2 text-xs text-white/70" role="status">
          {words.removed}
          <button type="button" className="btn btn-ghost" onClick={() => void hide(removed, false)}>
            {words.undo}
          </button>
        </p>
      )}
      <ul className="mt-2 divide-y divide-white/10">
        {found.items.map((item) => (
          <DeadlineRow
            key={item.mark}
            item={item}
            onOpen={() => setOpened(item)}
            onRemove={() => void hide(item.mark, true)}
          />
        ))}
      </ul>
      {opened && (
        <ProjectDocumentViewer
          place={{ projectId: opened.projectId, name: opened.document, page: opened.page }}
          onClose={() => setOpened(null)}
        />
      )}
    </section>
  )
}
