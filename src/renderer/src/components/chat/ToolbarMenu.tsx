import { useEffect, useRef, useState } from 'react'
import { ChevronDown } from 'lucide-react'

/** One line of a toolbar menu. */
export type ToolbarItem = { label: string; onPick: () => void }

/** The look of the round chips of the toolbar. */
export const CHIP = 'rounded-full border border-white/15 px-3 py-1 text-xs text-white/80 hover:bg-white/10'

/**
 * A chip under an answer that opens a small menu upwards. It closes on a pick, on a click
 * anywhere else and on Escape.
 *
 * @param props.label - the text of the chip
 * @param props.title - the heading shown above the lines, if any
 * @param props.items - the lines: their text and what to do when picked
 * @returns the chip and, while open, its menu
 */
export function ToolbarMenu({ label, title, items }: { label: string; title?: string; items: ToolbarItem[] }) {
  const [open, setOpen] = useState(false)
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const away = (event: Event) => {
      if (event instanceof KeyboardEvent ? event.key === 'Escape' : !box.current?.contains(event.target as Node))
        setOpen(false)
    }
    document.addEventListener('mousedown', away)
    document.addEventListener('keydown', away)
    return () => {
      document.removeEventListener('mousedown', away)
      document.removeEventListener('keydown', away)
    }
  }, [open])
  return (
    <div ref={box} className="relative">
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
        className={`${CHIP} flex items-center gap-1`}
      >
        {label}
        <ChevronDown size={12} aria-hidden="true" />
      </button>
      {open && (
        <div
          role="menu"
          className="absolute bottom-full left-0 z-20 mb-1 min-w-44 rounded-xl border border-white/10 bg-neutral-900 p-1 shadow-xl"
        >
          {title && <p className="px-2 py-1 text-[11px] text-white/40">{title}</p>}
          {items.map((item) => (
            <button
              key={item.label}
              type="button"
              role="menuitem"
              onClick={() => {
                setOpen(false)
                item.onPick()
              }}
              className="block w-full truncate rounded-lg px-2 py-1.5 text-left text-xs text-white/80 hover:bg-white/10"
            >
              {item.label}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
