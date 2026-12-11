import { TESTI } from '../../../../shared/lingue/index'
import { Candle } from '../automations/Candle'
import { MarkdownView } from '../chat/MarkdownView'
import { useQuickAsk } from './useQuickAsk'

/**
 * The small window that opens over any app: one line to ask, and the answer below it.
 * Enter sends, ⌘Enter (Ctrl+Enter elsewhere) opens the chat in the main window, Esc closes.
 * With no props: it reads everything from `window.lume`.
 *
 * @returns the window content
 */
export function QuickAsk() {
  const ask = useQuickAsk()
  const texts = TESTI[ask.language].quick
  const mac = /Mac/.test(navigator.userAgent)
  const busy = ask.phase === 'waiting' || ask.phase === 'writing'
  const showFooter = busy || ask.text.length > 0 || ask.answer.length > 0
  return (
    <div
      ref={ask.box}
      className="m-3 overflow-hidden rounded-3xl bg-[#1b1b1b] text-sm text-white/90 shadow-[0_14px_44px_rgba(0,0,0,0.55)] ring-1 ring-white/10"
    >
      <div className="flex h-16 items-center gap-3 px-5">
        <span className="shrink-0 [&_svg]:h-8 [&_svg]:w-4" aria-hidden="true">
          <Candle lit />
        </span>
        <input
          ref={ask.field}
          autoFocus
          value={ask.text}
          onChange={(event) => ask.setText(event.target.value)}
          placeholder={texts.placeholder}
          aria-label={texts.placeholder}
          className="block h-full min-w-0 flex-1 bg-transparent text-lg outline-none placeholder:text-white/30"
          onKeyDown={(event) => {
            if (event.key === 'Escape') ask.close()
            else if (event.key === 'Enter' && (mac ? event.metaKey : event.ctrlKey)) ask.openChat()
            else if (event.key === 'Enter' && !event.nativeEvent.isComposing) void ask.send()
          }}
        />
      </div>
      {(ask.answer || ask.phase === 'waiting' || ask.error) && (
        <div className="max-h-[300px] overflow-y-auto border-t border-white/[0.07] px-5 py-4 leading-6">
          {ask.phase === 'waiting' && <p className="text-white/50">{texts.waiting}</p>}
          {ask.answer && <MarkdownView text={ask.answer} streaming={busy} />}
          {ask.error && <p className="text-red-300">{ask.error}</p>}
        </div>
      )}
      {showFooter && (
        <div className="flex items-center justify-between px-5 pb-2.5 pt-1 text-[11px] text-white/30">
          <span>{mac ? texts.hint : texts.hintOther}</span>
          {busy && (
            <button type="button" onClick={ask.stop} className="text-white/60 hover:text-white">
              {texts.stop}
            </button>
          )}
        </div>
      )}
    </div>
  )
}
