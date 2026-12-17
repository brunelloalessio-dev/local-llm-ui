import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { currentYear, type YearSummary } from '../../../../shared/yearSummary'
import { useLanguage } from '../../language'
import { Modal } from '../common/Modal'

/**
 * «Your year with Fioca»: a window with the counts of the year, read from the computer when it opens.
 * Only numbers; no chat text is shown or sent anywhere.
 *
 * @param props.onClose closes the window
 * @returns the window, drawn at the end of the page
 */
export function YearSheet({ onClose }: { onClose: () => void }) {
  const { lingua, testi } = useLanguage()
  const words = testi.year
  const [summary, setSummary] = useState<YearSummary | null>(null)
  useEffect(() => {
    void window.lume.leggiAnno().then(setSummary, () => undefined)
  }, [])

  const [y, m, d] = (summary?.busiest?.day ?? '').split('-').map(Number)
  const busiest = summary?.busiest
    ? words.busiest(
        new Date(y, m - 1, d).toLocaleDateString(lingua, { day: 'numeric', month: 'long' }),
        summary.busiest.count
      )
    : ''
  const numbers = summary
    ? ([
        [summary.chats, words.chats],
        [summary.sent, words.sent],
        [summary.answers, words.answers],
        [summary.automatic, words.automatic]
      ] as const)
    : []
  const empty = summary !== null && summary.sent + summary.answers + summary.chats + summary.automatic === 0

  return createPortal(
    <div className="sheet-shade fixed inset-0 z-60 flex items-end justify-center bg-black/70 p-3 sm:items-center sm:p-6">
      <Modal label={words.title(summary?.year ?? currentYear())} onClose={onClose}>
        <div className="sheet-panel app-no-drag max-h-[min(680px,92dvh)] w-full max-w-md overflow-y-auto rounded-t-3xl border border-white/10 bg-raised p-5 shadow-2xl sm:rounded-2xl">
          <h2 className="mb-3 text-lg font-semibold">{words.title(summary?.year ?? currentYear())}</h2>
          {empty && <p className="text-sm text-white/70">{words.empty}</p>}
          {summary && !empty && (
            <>
              <dl className="grid grid-cols-2 gap-3">
                {numbers.map(([count, label]) => (
                  <div key={label} className="flex flex-col-reverse rounded-xl bg-white/5 p-3">
                    <dt className="text-xs text-white/70">{label}</dt>
                    <dd className="text-2xl font-semibold">{count.toLocaleString(lingua)}</dd>
                  </div>
                ))}
              </dl>
              {busiest && <p className="mt-3 text-sm">{busiest}</p>}
              {summary.topModel && <p className="mt-1 break-all text-sm">{words.topModel(summary.topModel)}</p>}
              {summary.keptDays > 0 && <p className="mt-3 text-xs text-white/70">{words.kept(summary.keptDays)}</p>}
            </>
          )}
          <p className="mt-3 text-xs leading-5 text-white/70">{words.note}</p>
          <div className="mt-4 flex justify-end">
            <button type="button" onClick={onClose} className="btn btn-solid">
              {words.close}
            </button>
          </div>
        </div>
      </Modal>
    </div>,
    document.body
  )
}
