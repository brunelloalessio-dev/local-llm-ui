import { ChevronRight } from 'lucide-react'

/**
 * A row of the settings that opens something: its name, a line of explanation and an arrow.
 *
 * @param props.name what the row is called
 * @param props.note the line under the name
 * @param props.onClick what happens on a click
 * @returns the row, as a button
 */
export function LinkRow({ name, note, onClick }: { name: string; note: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left hover:bg-white/5"
    >
      <span>
        {name}
        <span className="block text-xs leading-5 text-white/45">{note}</span>
      </span>
      <ChevronRight size={16} className="shrink-0 text-white/45" aria-hidden="true" />
    </button>
  )
}
