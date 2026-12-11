import { TESTI } from '../../../../shared/lingue/index'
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
  return (
    <div
      ref={ask.box}
      className="m-2 overflow-hidden rounded-2xl border border-white/10 bg-[#141414] text-sm text-white/90 shadow-2xl"
    >
      <input
        ref={ask.field}
        value={ask.text}
        onChange={(event) => ask.setText(event.target.value)}
        placeholder={texts.placeholder}
        aria-label={texts.placeholder}
        className="block h-14 w-full bg-transparent px-5 text-base outline-none placeholder:text-white/35"
        onKeyDown={(event) => {
          if (event.key === 'Escape') ask.close()
          else if (event.key === 'Enter' && (mac ? event.metaKey : event.ctrlKey)) ask.openChat()
          else if (event.key === 'Enter' && !event.nativeEvent.isComposing) void ask.send()
        }}
      />
      {(ask.answer || ask.phase === 'waiting' || ask.error) && (
        <div className="max-h-[330px] overflow-y-auto border-t border-white/10 px-5 py-3">
          {ask.phase === 'waiting' && <p className="text-white/50">{texts.waiting}</p>}
          {ask.answer && <MarkdownView text={ask.answer} streaming={busy} />}
          {ask.error && <p className="text-red-300">{ask.error}</p>}
        </div>
      )}
      <div className="flex items-center justify-between border-t border-white/10 px-5 py-1.5 text-xs text-white/35">
        <span>{mac ? texts.hint : texts.hintOther}</span>
        {busy && (
          <button type="button" onClick={ask.stop} className="text-white/60 hover:text-white">
            {texts.stop}
          </button>
        )}
      </div>
    </div>
  )
}
