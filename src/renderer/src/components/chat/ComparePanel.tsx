import { useEffect, useMemo, useRef } from 'react'
import { ChevronDown, ChevronUp } from 'lucide-react'
import { compareDocuments } from '../../../../shared/compareText'
import { useLanguage } from '../../language'
import { DiffView } from '../coding/DiffView'
import { useMessageBox } from './conversation'
import { COMPARE_PANEL, useRevisionPanel } from './revisionOpen'
import { Hint } from '../common/Hint'

/**
 * The panel beside the chat with what changed between the two attached documents, the first one as
 * «before». No model is asked. On a phone it covers the chat. No props: it reads the attachments.
 *
 * @returns the panel, or nothing when it is closed or the documents are no longer two
 */
export function ComparePanel() {
  const words = useLanguage().testi.compare
  const { openId, setOpenId } = useRevisionPanel()
  const { documents } = useMessageBox()
  const scroller = useRef<HTMLDivElement>(null)
  const open = openId === COMPARE_PANEL && documents.length === 2
  const before = open ? documents[0].testo : ''
  const after = open ? documents[1].testo : ''
  const result = useMemo(() => compareDocuments(before, after), [before, after])
  // ! Closed for good when the two documents go, or the next pair would open it by itself.
  const gone = openId === COMPARE_PANEL && documents.length !== 2
  useEffect(() => {
    if (gone) setOpenId(null)
  }, [gone, setOpenId])
  if (!open) return null

  /** Scrolls to the next or previous place that changed. */
  function jump(step: 1 | -1) {
    const box = scroller.current
    if (!box) return
    const starts = [...box.querySelectorAll<HTMLElement>('[data-changed]')].filter(
      (row) => !row.previousElementSibling?.hasAttribute('data-changed')
    )
    const top = box.getBoundingClientRect().top
    // How far each place is below the top third of the box.
    const offsets = starts.map((row) => row.getBoundingClientRect().top - top - box.clientHeight / 3)
    const index =
      step === 1 ? offsets.findIndex((offset) => offset > 4) : offsets.findLastIndex((offset) => offset < -4)
    if (index >= 0) box.scrollBy({ top: offsets[index] })
  }

  return (
    <aside
      aria-label={words.title}
      data-over-chat
      className="fixed inset-x-0 bottom-0 top-12 z-40 flex flex-col border-white/10 bg-raised md:static md:inset-auto md:z-auto md:w-[26rem] md:shrink-0 md:border-l"
    >
      <div className="flex items-center gap-3 px-4 py-3">
        <h2 className="min-w-0 flex-1 truncate text-sm font-semibold">
          {documents[0].nome} → {documents[1].nome}
        </h2>
        <button type="button" onClick={() => setOpenId(null)} className="btn btn-ghost">
          {words.close}
        </button>
      </div>
      <div className="flex items-center gap-2 px-4 pb-2">
        <p className="flex-1 text-xs text-white/70">{words.changes(result.changes)}</p>
        <Hint text={words.previous}>
          <button type="button" aria-label={words.previous} onClick={() => jump(-1)} className="btn btn-ghost">
            <ChevronUp size={14} />
          </button>
        </Hint>
        <Hint text={words.next}>
          <button type="button" aria-label={words.next} onClick={() => jump(1)} className="btn btn-ghost">
            <ChevronDown size={14} />
          </button>
        </Hint>
      </div>
      <div
        ref={scroller}
        className="selezionabile min-h-0 flex-1 overflow-y-auto border-t border-white/10 px-2 py-3 text-code leading-5"
      >
        {result.changes > 0 && <DiffView diff={result.diff} prose />}
      </div>
      {(documents[0].tagliato || documents[1].tagliato) && (
        <p className="px-4 py-2 text-xs text-white/70">{words.cut}</p>
      )}
    </aside>
  )
}
