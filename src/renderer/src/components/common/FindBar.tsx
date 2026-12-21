import { ChevronDown, ChevronUp, X } from 'lucide-react'
import { useFindField } from './findField'
import { useLanguage } from '../../language'
import { Hint } from './Hint'

/**
 * The find field of a chat or of a document: what to look for, which match is shown and the arrows to move.
 * Enter goes to the next match, Shift+Enter to the previous one, Escape closes.
 *
 * @returns the search row
 */
export function FindBar() {
  const { label, text, setText, position, total, goTo, close } = useFindField()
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
        placeholder={label}
        aria-label={label}
        className="min-w-0 flex-1 bg-transparent px-2 py-1 text-base text-white outline-none placeholder:text-white/50 md:text-sm"
      />
      <span role="status" className="shrink-0 text-xs text-white/70">
        {total === null ? '…' : total ? labels.matchOf(position, total) : text.trim() ? labels.noMatch : ''}
      </span>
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
