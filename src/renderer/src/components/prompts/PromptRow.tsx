import type { SavedPrompt } from '../../../../shared/prompts'
import { writeProcedureFile } from '../../../../shared/procedureFile'
import { useLanguage } from '../../language'
import { usePrompts } from './promptsState'

/**
 * One line of the library: name, what it is for, and «Use», «Edit» and, for a procedure, «Export».
 *
 * @param props.prompt the prompt or procedure
 * @param props.onEdit opens its form
 * @returns the line
 */
export function PromptRow({ prompt, onEdit }: { prompt: SavedPrompt; onEdit: () => void }) {
  const { onUse } = usePrompts()
  const texts = useLanguage().testi.prompts
  return (
    <li className="rounded-2xl bg-white/[0.05] p-3">
      <span className="flex items-center gap-2 font-medium">
        <span className="truncate">{prompt.nome}</span>
        {prompt.procedure && (
          <span className="shrink-0 rounded-full bg-white/10 px-2 text-micro font-normal text-white/70">
            {texts.procedureBadge}
          </span>
        )}
      </span>
      <span className="mt-0.5 line-clamp-2 block text-xs text-white/70">
        {prompt.procedure ? prompt.description || prompt.testo : prompt.testo}
      </span>
      <span className="mt-2 flex gap-2">
        <button type="button" onClick={() => onUse(prompt)} className="btn btn-solid btn-lg press">
          {texts.use}
        </button>
        <button
          type="button"
          onClick={onEdit}
          className="min-h-9 py-1 text-sm press rounded-full border border-white/20 px-4 hover:bg-white/10"
        >
          {texts.edit}
        </button>
        {prompt.procedure && (
          <button
            type="button"
            onClick={() => {
              const file = writeProcedureFile(prompt)
              void window.lume.exportMarkdown(file.name, file.content)
            }}
            className="min-h-9 py-1 text-sm press rounded-full border border-white/20 px-4 hover:bg-white/10"
          >
            {texts.exportFile}
          </button>
        )}
      </span>
    </li>
  )
}
