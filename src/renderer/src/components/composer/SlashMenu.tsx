import { useLanguage } from '../../language'
import type { SlashItem } from '../../../../shared/slashCommands'
import { usePrompts } from '../prompts/promptsState'

/**
 * The list of prompts that opens over the message box when the message starts with «/».
 *
 * @param props.items prompts that match what was typed
 * @param props.index which one is chosen
 * @param props.onPick uses one of them
 * @returns the list, with a line to open the library
 */
export function SlashMenu({
  items,
  index,
  onPick
}: {
  items: SlashItem[]
  index: number
  onPick: (prompt: SlashItem) => void
}) {
  const { prompts, onManage } = usePrompts()
  const texts = useLanguage().testi.prompts
  return (
    <div className="absolute inset-x-0 bottom-full z-30 mb-2 rounded-2xl border border-white/10 bg-overlay p-1.5 shadow-2xl">
      {items.length > 0 ? (
        <ul role="listbox" aria-label={texts.slashLabel} className="max-h-60 overflow-y-auto">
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
              <span className="flex items-center gap-2 text-sm">
                <span className="truncate">{prompt.nome}</span>
                {(prompt.procedure || prompt.command) && (
                  <span className="shrink-0 rounded-full bg-white/10 px-2 text-micro text-white/70">
                    {prompt.command ? texts.commandBadge : texts.procedureBadge}
                  </span>
                )}
              </span>
              <span className="block truncate text-xs text-white/70">
                {prompt.procedure ? prompt.description || prompt.testo : prompt.testo}
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="px-3 py-2 text-sm text-white/70">{prompts.length ? texts.slashNone : texts.slashEmpty}</p>
      )}
      <button
        type="button"
        onMouseDown={(event) => {
          event.preventDefault()
          onManage()
        }}
        className="mt-1 w-full rounded-xl px-3 py-2 text-left text-sm text-white hover:bg-white/[0.06]"
      >
        {texts.slashManage}
      </button>
      <p className="hidden px-3 pb-1 pt-1 text-xs text-white/70 md:block">{texts.slashKeys}</p>
    </div>
  )
}
