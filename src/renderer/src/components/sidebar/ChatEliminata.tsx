import { useEffect, useRef } from 'react'

/** Il tempo di accorgersi di aver eliminato la chat sbagliata. */
const DURATA = 8000

export function ChatEliminata({ onAnnulla, onFine }: { onAnnulla: () => void; onFine: () => void }) {
  const fine = useRef(onFine)
  fine.current = onFine

  useEffect(() => {
    const via = window.setTimeout(() => fine.current(), DURATA)
    return () => window.clearTimeout(via)
  }, [])

  return (
    // Sta sopra anche al cassetto del telefono, dove si elimina.
    <div className="pointer-events-none fixed inset-x-0 bottom-[calc(env(safe-area-inset-bottom)+10rem)] z-[60] flex justify-center px-3 md:left-[268px]">
      <div
        role="status"
        className="pointer-events-auto flex items-center gap-3 rounded-full border border-white/15 bg-[#1f1f1f] py-1 pl-4 pr-1.5 text-sm text-white/80 shadow-xl"
      >
        <span>Chat eliminata</span>
        <button type="button" onClick={onAnnulla} className="press rounded-full px-3 py-1.5 font-medium text-[#f4efe6] hover:bg-white/10">
          Annulla
        </button>
      </div>
    </div>
  )
}
