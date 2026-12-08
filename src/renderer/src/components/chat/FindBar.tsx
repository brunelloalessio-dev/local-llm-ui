import { ChevronDown, ChevronUp, X } from 'lucide-react'

/**
 * The find field of a chat: what to look for, which match is shown and the arrows to move.
 * Enter goes to the next match, Shift+Enter to the previous one, Escape closes.
 *
 * @param props.value the searched text
 * @param props.onChange called with the new text
 * @param props.position number of the current match, counted from 1 (0 when there is none)
 * @param props.total how many matches there are
 * @param props.onPrev goes to the previous match
 * @param props.onNext goes to the next match
 * @param props.onClose closes the search
 * @returns the search row
 */
export function FindBar({
  value,
  onChange,
  position,
  total,
  onPrev,
  onNext,
  onClose
}: {
  value: string
  onChange: (value: string) => void
  position: number
  total: number
  onPrev: () => void
  onNext: () => void
  onClose: () => void
}) {
  return (
    <div className="flex min-w-0 flex-1 items-center gap-1">
      <input
        autoFocus
        value={value}
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Enter') {
            event.preventDefault()
            if (event.shiftKey) onPrev()
            else onNext()
          }
          if (event.key === 'Escape') {
            event.preventDefault()
            onClose()
          }
        }}
        data-trova
        placeholder="Cerca in questa chat"
        aria-label="Cerca in questa chat"
        className="min-w-0 flex-1 bg-transparent px-2 py-1 text-base text-white outline-none placeholder:text-white/40 md:text-sm"
      />
      <span className="shrink-0 text-xs text-white/45">{total ? `${position}/${total}` : '0'}</span>
      <button type="button" aria-label="Precedente" onClick={onPrev} className="grid h-8 w-8 place-items-center rounded-full text-white/70 hover:bg-white/10">
        <ChevronUp size={16} />
      </button>
      <button type="button" aria-label="Successivo" onClick={onNext} className="grid h-8 w-8 place-items-center rounded-full text-white/70 hover:bg-white/10">
        <ChevronDown size={16} />
      </button>
      <button type="button" aria-label="Chiudi ricerca" onClick={onClose} className="grid h-8 w-8 place-items-center rounded-full text-white/70 hover:bg-white/10">
        <X size={16} />
      </button>
    </div>
  )
}
