import { useEffect, useRef, type ReactNode } from 'react'

/** Il foglio che si apre sopra la chat: dal basso sul telefono, al centro sul computer. */
export function Foglio({
  titolo,
  sotto,
  onClose,
  children
}: {
  titolo: string
  sotto?: string
  onClose: () => void
  children: ReactNode
}) {
  const chiudi = useRef(onClose)
  chiudi.current = onClose

  useEffect(() => {
    const tasto = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !event.defaultPrevented) chiudi.current()
    }
    window.addEventListener('keydown', tasto)
    return () => window.removeEventListener('keydown', tasto)
  }, [])

  return (
    <div className="sheet-shade fixed inset-0 z-40 flex items-end justify-center bg-black/70 p-3 sm:items-center sm:p-6" onMouseDown={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={titolo}
        className="sheet-panel app-no-drag max-h-[min(680px,92dvh)] w-full max-w-lg overflow-y-auto rounded-t-3xl border border-white/10 bg-[#141414] p-5 shadow-2xl sm:rounded-2xl"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="mb-2 flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="text-lg font-semibold">{titolo}</h2>
            {sotto && <p className="text-sm text-white/55">{sotto}</p>}
          </div>
          <button type="button" onClick={onClose} className="rounded-lg px-2 py-1 text-sm text-white/60 hover:bg-white/10">
            Chiudi
          </button>
        </div>
        {children}
      </div>
    </div>
  )
}
