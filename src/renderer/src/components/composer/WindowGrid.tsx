import type { WindowChoice } from '../../../../shared/windowPhoto'

/**
 * The windows to pick from, two for each row: a small picture with the title under it.
 *
 * @param props.windows the windows, the front one first
 * @param props.onPick called with the id of the one pressed
 * @returns the list
 */
export function WindowGrid({ windows, onPick }: { windows: WindowChoice[]; onPick: (id: string) => void }) {
  return (
    <ul className="grid grid-cols-2 gap-2">
      {windows.map((window) => (
        <li key={window.id}>
          <button
            type="button"
            onClick={() => onPick(window.id)}
            className="flex w-full flex-col gap-2 rounded-xl border border-white/10 p-2 text-left hover:bg-white/10"
          >
            <img src={window.thumbnail} alt="" className="aspect-video w-full rounded-lg bg-surface object-contain" />
            <span className="w-full truncate text-sm text-white">{window.name}</span>
          </button>
        </li>
      ))}
    </ul>
  )
}
