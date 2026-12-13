import { ChevronDown, ChevronUp, X } from 'lucide-react'
import { useFind } from './useFindInChat'
import { useLanguage } from '../../language'
import { Hint } from '../common/Hint'

/**
 * The find field of a chat: what to look for, which match is shown and the arrows to move.
 * Enter goes to the next match, Shift+Enter to the previous one, Escape closes.
 *
 * @returns the search row
 */
export function FindBar() {
  const { text, setText, position, total, goTo, close } = useFind()
  const labels = useLanguage().testi.chat
  return (
    <div className="flex min-w-0 flex-1 items-center gap-1">
      <input
        autoFocus
        value={text}
        onChange={(event) => setText(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Enter') {
            event.preventDefault()
            if (event.shiftKey) goTo(-1)
            else goTo(1)
          }
          if (event.key === 'Escape') {
            event.preventDefault()
            close()
          }
        }}
        data-trova
        placeholder={labels.find}
        aria-label={labels.find}
        className="min-w-0 flex-1 bg-transparent px-2 py-1 text-base text-white outline-none placeholder:text-white/50 md:text-sm"
      />
      <span className="shrink-0 text-xs text-white/70">{total ? `${position}/${total}` : '0'}</span>
      <Hint text={labels.previousMatch} keys="⇧↵">
        <button type="button" aria-label={labels.previousMatch} onClick={() => goTo(-1)} className="btn-icon">
          <ChevronUp size={16} />
        </button>
      </Hint>
      <Hint text={labels.nextMatch} keys="↵">
        <button type="button" aria-label={labels.nextMatch} onClick={() => goTo(1)} className="btn-icon">
          <ChevronDown size={16} />
        </button>
      </Hint>
      <Hint text={labels.closeFind} keys="Esc">
        <button type="button" aria-label={labels.closeFind} onClick={close} className="btn-icon">
          <X size={16} />
        </button>
      </Hint>
    </div>
  )
}
