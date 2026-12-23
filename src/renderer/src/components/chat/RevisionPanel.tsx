import { useState } from 'react'
import { finalText, type RevisionDecision } from '../../../../shared/revision'
import { useLanguage } from '../../language'
import { RevisionText } from './RevisionText'
import { useChatCommands, useOpenChat } from './conversation'
import { copyText } from './share'
import { useRevisionPanel } from './revisionOpen'

/**
 * The panel beside the chat with a revised text: the changes in place, how many are decided, «Accept
 * all» and «Reject all», and the final text to copy or save. On a phone it covers the chat.
 * No props: it reads which revision is open from the chat screen.
 *
 * @returns the panel, or nothing when no revision is open
 */
export function RevisionPanel() {
  const words = useLanguage().testi.revision
  const { openId, setOpenId } = useRevisionPanel()
  const { conversation } = useOpenChat()
  const { onRevision } = useChatCommands()
  const [notice, setNotice] = useState('')
  const revision = conversation?.messages.find((message) => message.id === openId)?.revision
  if (!openId || !revision) return null
  const decided = revision.decisions.filter((decision) => decision !== 'pending').length

  /**
   * Records a decision and shows what went wrong, if anything.
   *
   * @param index the change, or -1 for all of them
   * @param decision what was decided
   */
  async function decide(index: number, decision: RevisionDecision) {
    const message = openId as string
    setNotice(await onRevision(message, index, decision))
  }

  /** Copies the final text and says so for a moment. */
  function copy() {
    if (!revision) return
    setNotice(copyText(finalText(revision)) ? words.copied : words.failed)
    window.setTimeout(() => setNotice(''), 1500)
  }

  /** Saves the final text as a Word file, from the window. */
  async function save() {
    if (!revision) return
    const result = await window.lume.exportDocx(revision.name || words.title, finalText(revision))
    setNotice(result?.ok ? words.saved : '')
  }

  return (
    <aside
      aria-label={words.title}
      data-over-chat
      className="fixed inset-x-0 bottom-0 top-12 z-40 flex flex-col border-white/10 bg-raised md:static md:inset-auto md:z-auto md:w-[26rem] md:shrink-0 md:border-l"
    >
      <div className="flex items-center gap-3 px-4 py-3">
        <div className="min-w-0 flex-1">
          <h2 className="truncate text-sm font-semibold">{revision.name || words.title}</h2>
          <p className="text-xs text-white/70">{words.progress(decided, revision.decisions.length)}</p>
        </div>
        <button type="button" onClick={() => setOpenId(null)} className="btn btn-ghost">
          {words.close}
        </button>
      </div>
      <div className="flex gap-2 px-4 pb-2">
        <button type="button" onClick={() => void decide(-1, 'accepted')} className="btn btn-outline">
          {words.acceptAll}
        </button>
        <button type="button" onClick={() => void decide(-1, 'rejected')} className="btn btn-ghost">
          {words.rejectAll}
        </button>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto border-y border-white/10 px-4 py-3">
        <RevisionText revision={revision} onDecide={(index, decision) => void decide(index, decision)} />
      </div>
      <div className="px-4 py-3">
        <p className="mb-2 text-xs text-white/70">{words.note}</p>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={copy} className="btn btn-solid">
            {words.copy}
          </button>
          {window.lume.kind !== 'remote' && (
            <button type="button" onClick={() => void save()} className="btn btn-outline">
              {words.save}
            </button>
          )}
          {notice && <span className="text-xs text-white/70">{notice}</span>}
        </div>
      </div>
    </aside>
  )
}
