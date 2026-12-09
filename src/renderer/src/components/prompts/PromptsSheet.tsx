import { useState } from 'react'
import { Sheet } from '../common/Sheet'
import { useLanguage } from '../../language'
import { newId } from '../../newId'
import { PromptForm } from './PromptForm'
import { usePrompts } from './promptsState'

/**
 * The sheet of the library of prompts: the list, with «Use» on each, and the form to write or change one.
 * With no props: it reads `usePrompts`.
 *
 * @returns the sheet
 */
export function PromptsSheet() {
  const { prompts, onUse } = usePrompts()
  const texts = useLanguage().testi.prompts
  // The id of the prompt being edited; a new id for a new one; null for the list.
  const [editing, setEditing] = useState<string | null>(null)

  if (editing) {
    return (
      <Sheet title={prompts.some((item) => item.id === editing) ? texts.edit : texts.newTitle}>
        <PromptForm id={editing} onDone={() => setEditing(null)} />
      </Sheet>
    )
  }
  return (
    <Sheet title={texts.title} subtitle={texts.subtitle}>
      <div className="space-y-2 text-sm">
        {!prompts.length && <p className="py-3 text-white/55">{texts.none}</p>}
        <ul className="space-y-2">
          {prompts.map((prompt) => (
            <li key={prompt.id} className="rounded-2xl bg-white/[0.05] p-3">
              <span className="block truncate font-medium">{prompt.nome}</span>
              <span className="mt-0.5 line-clamp-2 text-xs text-white/50">{prompt.testo}</span>
              <span className="mt-2 flex gap-2">
                <button
                  type="button"
                  onClick={() => onUse(prompt.testo)}
                  className="tono press rounded-full px-4 py-1.5 font-medium"
                >
                  {texts.use}
                </button>
                <button
                  type="button"
                  onClick={() => setEditing(prompt.id)}
                  className="press rounded-full border border-white/20 px-4 py-1.5 hover:bg-white/10"
                >
                  {texts.edit}
                </button>
              </span>
            </li>
          ))}
        </ul>
        <button
          type="button"
          onClick={() => setEditing(newId())}
          className="press w-full rounded-full border border-dashed border-white/25 py-2.5 hover:bg-white/10"
        >
          + {texts.newPrompt}
        </button>
      </div>
    </Sheet>
  )
}
