import { ArrowRight } from 'lucide-react'
import type { TidyItem } from '../../../../shared/tidy'
import { useLanguage } from '../../language'

/** The files of a row: one, or those the program puts aside together. */
export type TidyLine = { items: TidyItem[]; place: string }

/**
 * A row of the list: a file with its new name and its folder, or a group such as the old installers.
 *
 * @param props.line the files and where they go
 * @param props.on whether it has its tick
 * @param props.onTick gives it, or takes it away
 * @returns the row
 */
export function TidyRow({ line, on, onTick }: { line: TidyLine; on: boolean; onTick: (on: boolean) => void }) {
  const words = useLanguage().testi.tidy
  const [first] = line.items
  const { was, name, group, doubt } = first
  const title = group ? words[group](line.items.length) : (name ?? was)
  return (
    <li className="flex items-start gap-3 py-2">
      <input
        type="checkbox"
        className="mt-1 size-4 shrink-0 accent-cream"
        aria-label={words.tick(title)}
        disabled={!name}
        checked={on}
        onChange={(event) => onTick(event.target.checked)}
      />
      <div className="min-w-0 flex-1">
        <p className="break-words">{title}</p>
        {group ? (
          <details className="text-xs text-white/70">
            <summary className="cursor-pointer">
              {line.items
                .slice(0, 2)
                .map((item) => item.was)
                .join(', ')}
              …
            </summary>
            <ul>
              {line.items.map((item) => (
                <li key={item.id} className="break-all">
                  {item.was}
                </li>
              ))}
            </ul>
          </details>
        ) : (
          name && name !== was && <p className="break-all text-xs text-white/70">{words.was(was)}</p>
        )}
        {name && (
          <p className="flex items-center gap-1 text-xs text-white/70">
            <ArrowRight size={12} className="shrink-0" aria-hidden="true" />
            <span className="min-w-0 break-words">{line.place}</span>
          </p>
        )}
        {doubt && <p className="text-xs text-amber-100/80">{words[doubt]}</p>}
      </div>
    </li>
  )
}
