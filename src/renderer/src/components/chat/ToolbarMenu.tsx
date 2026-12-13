import { useEffect, useRef, useState } from 'react'
import { ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react'
import { useLanguage } from '../../language'
import { MenuChoices } from './MenuChoices'

/**
 * One line of a toolbar menu: something to do, a submenu, or one word with its formats side by side.
 */
export type ToolbarItem =
  | { label: string; onPick: () => void }
  | { label: string; items: ToolbarItem[] }
  | { label: string; choices: { short: string; label: string; onPick: () => void }[] }

/** The look of the round chips of the toolbar. */
export const CHIP = 'btn btn-outline'

/** Height of one line of the menu, and the room kept for the bar at the top of the window. */
const LINE_PX = 32
const TOP_BAR_PX = 64

/**
 * A chip under an answer that opens a small menu upwards, or downwards when the lines would
 * not fit above it. It closes on a pick, on a click
 * anywhere else and on Escape. A line with its own items opens them in the same box, with a way back.
 *
 * @param props.label - the text of the chip
 * @param props.title - the heading shown above the lines, if any
 * @param props.items - the lines: their text and what to do when picked
 * @returns the chip and, while open, its menu
 */
export function ToolbarMenu({ label, title, items }: { label: string; title?: string; items: ToolbarItem[] }) {
  const [open, setOpen] = useState(false)
  const [down, setDown] = useState(false)
  /** Label of the submenu on screen, null for the first level. */
  const [inside, setInside] = useState<string | null>(null)
  const { testi } = useLanguage()
  const group = items.find((item) => item.label === inside)
  const lines = group && 'items' in group ? group.items : items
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
        onClick={() => {
          // ! Measured at the click: the answer may have been scrolled since the last one.
          const top = box.current?.getBoundingClientRect().top ?? Infinity
          setDown(top < (items.length + (title ? 1 : 0)) * LINE_PX + TOP_BAR_PX)
          setInside(null)
          setOpen((value) => !value)
        }}
        className={`${CHIP} flex items-center gap-1`}
      >
        {label}
        <ChevronDown size={12} aria-hidden="true" />
      </button>
      {open && (
        <div
          role="menu"
          className={`absolute left-0 z-20 min-w-56 ${down ? 'top-full mt-1' : 'bottom-full mb-1'} rounded-xl border border-white/10 bg-overlay p-1 shadow-xl`}
        >
          {title && <p className="px-2 py-1 text-micro text-white/50">{title}</p>}
          {group && (
            <button
              type="button"
              role="menuitem"
              onClick={() => setInside(null)}
              className="flex w-full items-center gap-1 border-b border-white/10 px-2 py-1.5 text-left text-xs text-white/50 hover:text-white/90"
            >
              <ChevronLeft size={12} aria-hidden="true" />
              {testi.chat.menuBack}
            </button>
          )}
          {lines.map((item) =>
            'choices' in item ? (
              <MenuChoices key={item.label} item={item} close={() => setOpen(false)} />
            ) : (
              <button
                key={item.label}
                type="button"
                role="menuitem"
                aria-haspopup={'items' in item ? 'menu' : undefined}
                onClick={() => {
                  if ('items' in item) return setInside(item.label)
                  setOpen(false)
                  item.onPick()
                }}
                className="flex w-full items-center justify-between gap-3 rounded-lg px-2 py-1.5 text-left text-xs text-white/70 hover:bg-white/10"
              >
                <span className="truncate">{item.label}</span>
                {'items' in item && <ChevronRight size={12} aria-hidden="true" />}
              </button>
            )
          )}
        </div>
      )}
    </div>
  )
}
