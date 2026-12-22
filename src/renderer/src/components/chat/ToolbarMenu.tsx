import { useEffect, useRef, useState } from 'react'
import { ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react'
import { useLanguage } from '../../language'
import { usePopover } from '../common/usePopover'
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

/** The look of the buttons under an answer: all alike, quiet, with no frame. */
export const TOOL = 'btn btn-ghost'

/** Height of one line of the menu, and the room kept for the bar at the top of the window. */
const LINE_PX = 36
const TOP_BAR_PX = 64
/** The width of the box (`min-w-56`). */
const MENU_PX = 224

/**
 * A chip under an answer that opens a small menu upwards, or downwards when the lines would
 * not fit above it. It closes on a pick, on a click
 * anywhere else and on Escape. A line with its own items opens them in the same box, with a way back.
 *
 * @param props.label - the text of the chip
 * @param props.items - the lines: their text and what to do when picked
 * @returns the chip and, while open, its menu
 */
export function ToolbarMenu({ label, items }: { label: string; items: ToolbarItem[] }) {
  const { open, setOpen, box } = usePopover()
  const [down, setDown] = useState(false)
  /** Labels of the submenus entered, one per level; empty on the first. */
  const [path, setPath] = useState<string[]>([])
  const [right, setRight] = useState(false)
  const menu = useRef<HTMLDivElement>(null)
  // In a short chat on a phone the last lines would open under the message box: the chat scrolls to show them.
  useEffect(() => {
    // ! scrollIntoView returns a promise here: returned by the effect, React would call it as the cleanup.
    if (open) void menu.current?.scrollIntoView({ block: 'nearest' })
  }, [open, path])
  const { testi } = useLanguage()
  const lines = path.reduce((level, name) => {
    const group = level.find((item) => item.label === name)
    return group && 'items' in group ? group.items : level
  }, items)
  return (
    <div ref={box} className="relative">
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => {
          // ! Measured at the click: the answer may have been scrolled since the last one.
          const top = box.current?.getBoundingClientRect().top ?? Infinity
          setDown(top < items.length * LINE_PX + TOP_BAR_PX)
          // Near the right edge of a phone the box opens leftwards, or it would be cut.
          setRight((box.current?.getBoundingClientRect().left ?? 0) + MENU_PX > window.innerWidth)
          setPath([])
          setOpen((value) => !value)
        }}
        className={`${TOOL} flex items-center gap-1`}
      >
        {label}
        <ChevronDown size={12} aria-hidden="true" />
      </button>
      {open && (
        <div
          ref={menu}
          role="menu"
          className={`absolute ${right ? 'right-0' : 'left-0'} z-20 min-w-56 ${down ? 'menu-above-dock top-full mt-1' : 'bottom-full mb-1'} rounded-xl border border-white/10 bg-overlay p-1 shadow-xl`}
        >
          {path.length > 0 && (
            <button
              type="button"
              role="menuitem"
              onClick={() => setPath(path.slice(0, -1))}
              className="flex w-full items-center gap-1 border-b border-white/10 px-2 py-1.5 text-left text-sm text-white"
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
                  if ('items' in item) return setPath([...path, item.label])
                  setOpen(false)
                  item.onPick()
                }}
                className="flex w-full items-center justify-between gap-3 rounded-lg px-2 py-1.5 text-left text-sm text-white hover:bg-white/10"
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
