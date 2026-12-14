import { useLanguage } from '../../language'
import type { SavedPrompt } from '../../../../shared/prompts'

/**
 * The list of example requests that opens over the message box when the message is «/esempi». The same
 * keys as the library of prompts: the text of the one chosen goes into the box, to be changed.
 *
 * @param props.items the examples
 * @param props.index which one is chosen
 * @param props.onPick uses one of them
 * @returns the list, with a line that says why they are short
 */
export function ExamplesMenu({
  items,
  index,
  onPick
}: {
  items: SavedPrompt[]
  index: number
  onPick: (prompt: SavedPrompt) => void
}) {
  const texts = useLanguage().testi.prompts
  return (
    <div className="absolute inset-x-0 bottom-full z-30 mb-2 rounded-2xl border border-white/10 bg-overlay p-1.5 shadow-2xl">
      <p className="px-3 py-1.5 text-xs text-white/70">{texts.examplesNote}</p>
      <ul role="listbox" aria-label={texts.examplesLabel} className="max-h-60 overflow-y-auto">
        {items.map((prompt, at) => (
          <li
            key={prompt.id}
            role="option"
            aria-selected={at === index}
            // mousedown, not click: the box must not lose focus before the choice.
            onMouseDown={(event) => {
              event.preventDefault()
              onPick(prompt)
            }}
            className={`cursor-pointer rounded-xl px-3 py-2 ${at === index ? 'bg-white/10' : 'hover:bg-white/[0.06]'}`}
          >
            <span className="block truncate text-sm">{prompt.nome}</span>
            <span className="block truncate text-xs text-white/70">{prompt.testo}</span>
          </li>
        ))}
      </ul>
      <p className="hidden px-3 pb-1 pt-1 text-xs text-white/70 md:block">{texts.slashKeys}</p>
    </div>
  )
}
