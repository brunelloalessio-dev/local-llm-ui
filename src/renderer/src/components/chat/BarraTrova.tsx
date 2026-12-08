import { ChevronDown, ChevronUp, X } from 'lucide-react'

export function BarraTrova({
  value,
  onChange,
  indice,
  totale,
  onPrev,
  onNext,
  onClose
}: {
  value: string
  onChange: (value: string) => void
  indice: number
  totale: number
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
      <span className="shrink-0 text-xs text-white/45">{totale ? `${indice}/${totale}` : '0'}</span>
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
