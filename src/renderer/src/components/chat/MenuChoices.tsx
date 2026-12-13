import type { ToolbarItem } from './ToolbarMenu'

/**
 * One word of a menu with its formats side by side, such as «Chat  .md .pdf».
 *
 * @param props.item - the word and its choices; each choice has a full label for screen readers
 * @param props.close - closes the menu after a pick
 * @returns the row
 */
export function MenuChoices({ item, close }: { item: Extract<ToolbarItem, { choices: unknown }>; close: () => void }) {
  return (
    <div className="flex items-center justify-between gap-3 px-2 py-1 text-xs text-white/70">
      <span>{item.label}</span>
      <span className="flex gap-1">
        {item.choices.map((choice) => (
          <button
            key={choice.short}
            type="button"
            role="menuitem"
            aria-label={choice.label}
            onClick={() => {
              close()
              choice.onPick()
            }}
            className="text-white rounded-md border border-white/10 px-1.5 py-1 text-xs hover:bg-white/10"
          >
            {choice.short}
          </button>
        ))}
      </span>
    </div>
  )
}
