import { useEffect, useState } from 'react'
import { decisionsText } from '../../../../shared/decisions'
import { useLanguage } from '../../language'
import { useOpenChat } from './conversation'
import { DECISIONS_PANEL, useRevisionPanel } from './revisionOpen'
import { copyText } from './share'

/**
 * The panel beside the chat with «What I decided so far»: decisions, things to do and facts that the
 * chat's model drew from it, with Update and Copy. Opening it the first time draws them. On a phone it
 * covers the chat. No props: it reads the open chat and whether the panel is open.
 *
 * @returns the panel, or nothing when it is closed
 */
export function DecisionsPanel() {
  const words = useLanguage().testi.reliability.decisions
  const { openId, setOpenId } = useRevisionPanel()
  const { conversation, busy } = useOpenChat()
  const [working, setWorking] = useState(false)
  const [notice, setNotice] = useState('')
  const open = openId === DECISIONS_PANEL
  const decisions = conversation?.decisions
  const chatId = conversation?.id ?? ''

  /** Asks the computer to draw the lists again. */
  async function update() {
    if (!chatId) return
    setWorking(true)
    setNotice('')
    const result = await window.lume.estraiDecisioni(chatId)
    setWorking(false)
    if (!result.ok) setNotice(result.errore ?? '')
  }

  // The first opening on a chat without lists draws them at once.
  useEffect(() => {
    if (!open || !chatId || decisions || busy) return
    const timer = window.setTimeout(() => void update(), 0)
    return () => window.clearTimeout(timer)
    // oxlint-disable-next-line react-hooks/exhaustive-deps -- only when it opens or the chat changes
  }, [open, chatId])

  if (!open || !conversation) return null
  const sections = (['decisions', 'todos', 'facts'] as const).filter((key) => decisions?.[key].length)

  /** Copies the lists and says so for a moment. */
  function copy() {
    if (!decisions || !copyText(decisionsText(decisions, words.titles))) return
    setNotice(words.copied)
    window.setTimeout(() => setNotice(''), 1500)
  }

  return (
    <aside
      aria-label={words.title}
      className="fixed inset-x-0 bottom-0 top-12 z-40 flex flex-col border-white/10 bg-raised md:static md:inset-auto md:z-auto md:w-[26rem] md:shrink-0 md:border-l"
    >
      <div className="flex items-center gap-3 px-4 py-3">
        <h2 className="min-w-0 flex-1 truncate text-sm font-semibold">{words.title}</h2>
        <button type="button" onClick={() => setOpenId(null)} className="btn btn-ghost">
          {words.close}
        </button>
      </div>
      <div className="min-h-0 flex-1 space-y-4 overflow-y-auto border-y border-white/10 px-4 py-3">
        {working && <p className="text-sm text-white/60">{words.reading}</p>}
        {!working && decisions && sections.length === 0 && <p className="text-sm text-white/60">{words.empty}</p>}
        {!working &&
          sections.map((key) => (
            <section key={key}>
              <h3 className="mb-1 text-micro font-medium uppercase tracking-wide text-white/50">{words.titles[key]}</h3>
              <ul className="selezionabile space-y-1 text-sm leading-6 text-white/90">
                {decisions?.[key].map((item, index) => (
                  <li key={`${key}-${index}`} className="flex gap-2">
                    <span aria-hidden="true" className="text-white/50">
                      •
                    </span>
                    <span className="min-w-0">{item}</span>
                  </li>
                ))}
              </ul>
            </section>
          ))}
      </div>
      <div className="px-4 py-3">
        {decisions && (
          <p className="mb-2 text-xs text-white/50">
            {words.when(new Date(decisions.at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }))}
          </p>
        )}
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={() => void update()} disabled={working || busy} className="btn btn-outline">
            {words.update}
          </button>
          <button type="button" onClick={copy} disabled={!sections.length} className="btn btn-ghost">
            {words.copy}
          </button>
          {notice && <span className="text-xs text-white/60">{notice}</span>}
        </div>
      </div>
    </aside>
  )
}
