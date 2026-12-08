import { ChevronDown, ChevronUp, X } from 'lucide-react'
import { useFind } from './useFindInChat'

/**
 * The find field of a chat: what to look for, which match is shown and the arrows to move.
 * Enter goes to the next match, Shift+Enter to the previous one, Escape closes.
 *
 * @returns the search row
 */
export function FindBar() {
  const { text, setText, position, total, goTo, close } = useFind()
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
        placeholder="Cerca in questa chat"
        aria-label="Cerca in questa chat"
        className="min-w-0 flex-1 bg-transparent px-2 py-1 text-base text-white outline-none placeholder:text-white/40 md:text-sm"
      />
      <span className="shrink-0 text-xs text-white/45">{total ? `${position}/${total}` : '0'}</span>
      <button
        type="button"
        aria-label="Precedente"
        onClick={() => goTo(-1)}
        className="grid h-8 w-8 place-items-center rounded-full text-white/70 hover:bg-white/10"
      >
        <ChevronUp size={16} />
      </button>
      <button
        type="button"
        aria-label="Successivo"
        onClick={() => goTo(1)}
        className="grid h-8 w-8 place-items-center rounded-full text-white/70 hover:bg-white/10"
      >
        <ChevronDown size={16} />
      </button>
      <button
        type="button"
        aria-label="Chiudi ricerca"
        onClick={close}
        className="grid h-8 w-8 place-items-center rounded-full text-white/70 hover:bg-white/10"
      >
        <X size={16} />
      </button>
    </div>
  )
}
