import { useState } from 'react'
import { morningPage, morningPaper } from '../../../../shared/morning'
import { useLanguage } from '../../language'
import type { ProjectDocumentPlace } from '../chat/useCitation'
import { PrintButton } from '../common/PrintButton'
import { Sheet } from '../common/Sheet'
import { ProjectDocumentViewer } from '../viewer/ProjectDocumentViewer'
import { MorningChoices } from './MorningChoices'
import { MorningRow } from './MorningRow'
import { MorningWords } from './MorningWords'
import { MorningContext } from './morningContext'
import { useMorning } from './useMorning'

/**
 * The morning sheet (proposal A of 23/12/2026): today, what waits and what is outside, each line with where it comes
 * from. Opened, it asks nothing of the model. No props.
 *
 * @returns the sheet
 */
export function MorningSheet() {
  const { lingua, testi } = useLanguage()
  const words = testi.morning
  const state = useMorning()
  const [opened, setOpened] = useState<ProjectDocumentPlace | null>(null)
  const { data } = state
  const page = data && morningPage(data, testi, lingua)
  const said = data
    ? new Date(`${data.day}T12:00:00`).toLocaleDateString(testi.week.deadlines.locale, {
        weekday: 'long',
        day: 'numeric',
        month: 'long'
      })
    : words.menu
  const title = said.charAt(0).toUpperCase() + said.slice(1)
  return (
    <MorningContext.Provider value={{ ...state, open: setOpened }}>
      <Sheet title={title}>
        <div className="space-y-4 text-sm">
          {!data || !page ? (
            <p className="text-white/70">{words.loading}</p>
          ) : (
            <>
              <div className="flex items-start gap-3">
                <div className="min-w-0 flex-1">
                  <MorningWords />
                </div>
                <PrintButton page={() => morningPaper(title, data.lines, page)} />
              </div>
              {page.parts.length === 0 && <p>{words.empty}</p>}
              {page.parts.map((part) => (
                <section key={part.id} aria-label={part.title}>
                  <h3 className="text-xs text-white/70">{part.title}</h3>
                  <ul>
                    {part.lines.map((line, index) => (
                      <MorningRow key={index} line={line} />
                    ))}
                  </ul>
                </section>
              ))}
              <div className="space-y-1 border-t border-white/10 pt-3 text-xs text-white/70">
                {page.notes.map((note) => (
                  <p key={note}>{note}</p>
                ))}
                <p>{words.every}</p>
              </div>
              <MorningChoices />
            </>
          )}
        </div>
      </Sheet>
      {opened && <ProjectDocumentViewer place={opened} onClose={() => setOpened(null)} />}
    </MorningContext.Provider>
  )
}
