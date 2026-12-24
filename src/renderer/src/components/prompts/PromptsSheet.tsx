import { useState } from 'react'
import { EmptyState } from '../common/EmptyState'
import { Sheet } from '../common/Sheet'
import { useLanguage } from '../../language'
import { newId } from '../../newId'
import { ImportProcedure } from './ImportProcedure'
import { PromptForm } from './PromptForm'
import { PromptRow } from './PromptRow'
import { usePrompts } from './promptsState'

/**
 * The sheet of the library of prompts: the list, with «Use» on each, and the form to write or change one.
 * With no props: it reads `usePrompts`.
 *
 * @returns the sheet
 */
export function PromptsSheet() {
  const { prompts } = usePrompts()
  const texts = useLanguage().testi.prompts
  // The prompt being edited, or a new one (a new id); null for the list.
  const [editing, setEditing] = useState<{ id: string; procedure: boolean } | null>(null)

  if (editing) {
    return (
      <Sheet
        title={
          prompts.some((item) => item.id === editing.id)
            ? texts.edit
            : editing.procedure
              ? texts.newProcedureTitle
              : texts.newTitle
        }
      >
        <PromptForm id={editing.id} asProcedure={editing.procedure} onDone={() => setEditing(null)} />
      </Sheet>
    )
  }
  const begin = (procedure: boolean) => () => setEditing({ id: newId(), procedure })
  return (
    <Sheet title={texts.title} subtitle={texts.subtitle}>
      <div className="space-y-2 text-sm">
        {prompts.length ? (
          <>
            <ul className="space-y-2">
              {prompts.map((prompt) => (
                <PromptRow
                  key={prompt.id}
                  prompt={prompt}
                  onEdit={() => setEditing({ id: prompt.id, procedure: prompt.procedure === true })}
                />
              ))}
            </ul>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={begin(false)}
                className="min-h-9 py-1 text-sm press flex-1 rounded-full border border-dashed border-white/20 hover:bg-white/10"
              >
                + {texts.newPrompt}
              </button>
              <button
                type="button"
                onClick={begin(true)}
                className="min-h-9 py-1 text-sm press flex-1 rounded-full border border-dashed border-white/20 hover:bg-white/10"
              >
                + {texts.newProcedure}
              </button>
            </div>
          </>
        ) : (
          <EmptyState title={texts.none} line={texts.noneHint}>
            <button type="button" onClick={begin(false)} className="btn btn-solid">
              {texts.newPrompt}
            </button>
            <button type="button" onClick={begin(true)} className="btn btn-outline">
              {texts.newProcedure}
            </button>
          </EmptyState>
        )}
        <ImportProcedure />
      </div>
    </Sheet>
  )
}
