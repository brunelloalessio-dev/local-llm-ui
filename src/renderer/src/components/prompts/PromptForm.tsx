import { useState } from 'react'
import { ChevronLeft } from 'lucide-react'
import type { PromptResult } from '../../../../shared/types'
import { useLanguage } from '../../language'
import { usePrompts } from './promptsState'
import {
  AUTOMATION_NOTES_MAX,
  PROCEDURE_DESCRIPTION_MAX,
  PROMPT_NAME_MAX,
  PROMPT_TEXT_MAX
} from '../../../../shared/limits'

/**
 * The form of one prompt or procedure: name, text and, for a procedure, what it is for; with «Save» and,
 * for a saved one, «Delete».
 *
 * @param props.id id of the prompt; a new one if none is saved with it
 * @param props.asProcedure whether a new one starts as a procedure; a saved one keeps its kind
 * @param props.onDone goes back to the list
 * @returns the form
 */
export function PromptForm({ id, asProcedure, onDone }: { id: string; asProcedure: boolean; onDone: () => void }) {
  const { prompts, onState } = usePrompts()
  const texts = useLanguage().testi.prompts
  const saved = prompts.find((item) => item.id === id)
  const [name, setName] = useState(saved?.nome ?? '')
  const [text, setText] = useState(saved?.testo ?? '')
  const [procedure, setProcedure] = useState(saved ? saved.procedure === true : asProcedure)
  const [about, setAbout] = useState(saved?.description ?? '')
  const [notebook, setNotebook] = useState(saved?.notebook === true)
  const [notes, setNotes] = useState(saved?.notes ?? '')
  const [errorText, setErrorText] = useState('')

  /**
   * Runs an operation on the computer and shows what went wrong.
   *
   * @param operation call to make
   * @returns true if it went well
   */
  async function ask(operation: () => Promise<PromptResult>): Promise<boolean> {
    setErrorText('')
    try {
      const result = await operation()
      onState(result.state)
      if (!result.ok) setErrorText(result.errore || texts.failed)
      return result.ok
    } catch (error) {
      setErrorText(error instanceof Error ? error.message : texts.unreachable)
      return false
    }
  }

  /** Saves, unless the text is empty. */
  async function save() {
    if (!text.trim()) return setErrorText(texts.missing)
    if (
      await ask(() =>
        window.lume.salvaPrompt({
          id,
          nome: name,
          testo: text,
          ...(procedure ? { procedure, description: about, ...(notebook ? { notebook, notes } : {}) } : {})
        })
      )
    )
      onDone()
  }

  /** Deletes after asking. */
  async function remove() {
    if (!window.confirm(texts.confirmRemove(name || text.slice(0, 30)))) return
    if (await ask(() => window.lume.eliminaPrompt(id))) onDone()
  }

  return (
    <form
      noValidate
      className="space-y-3 text-sm"
      onSubmit={(event) => {
        event.preventDefault()
        void save()
      }}
    >
      <button type="button" onClick={onDone} className="-ml-1 flex items-center gap-1 text-white/60 hover:text-white">
        <ChevronLeft size={16} aria-hidden="true" />
        {texts.all}
      </button>
      <label className="block">
        <span className="mb-1 block text-xs text-white/50">{texts.name}</span>
        <input
          value={name}
          maxLength={PROMPT_NAME_MAX}
          placeholder={texts.namePlaceholder}
          onChange={(event) => setName(event.target.value)}
          className="field"
        />
      </label>
      <label className="flex items-center gap-2 text-white/70">
        <input type="checkbox" checked={procedure} onChange={(event) => setProcedure(event.target.checked)} />
        {texts.asProcedure}
      </label>
      {procedure && (
        <>
          <p className="text-xs leading-5 text-white/50">{texts.procedureHint}</p>
          <label className="block">
            <span className="mb-1 block text-xs text-white/50">{texts.description}</span>
            <input
              value={about}
              maxLength={PROCEDURE_DESCRIPTION_MAX}
              placeholder={texts.descriptionPlaceholder}
              onChange={(event) => setAbout(event.target.value)}
              className="field"
            />
          </label>
          <label className="flex items-center gap-2 text-white/70">
            <input type="checkbox" checked={notebook} onChange={(event) => setNotebook(event.target.checked)} />
            {texts.notebook}
          </label>
          {notebook && (
            <label className="block">
              <textarea
                value={notes}
                maxLength={AUTOMATION_NOTES_MAX}
                rows={3}
                placeholder={texts.notebookPlaceholder}
                aria-label={texts.notebook}
                onChange={(event) => setNotes(event.target.value)}
                className="field resize-y"
              />
              <span className="mt-1 block text-xs leading-5 text-white/50">{texts.notebookHelp}</span>
            </label>
          )}
        </>
      )}
      <label className="block">
        <span className="mb-1 block text-xs text-white/50">{texts.text}</span>
        <textarea
          value={text}
          maxLength={PROMPT_TEXT_MAX}
          rows={procedure ? 9 : 6}
          placeholder={procedure ? texts.procedureTextPlaceholder : texts.textPlaceholder}
          onChange={(event) => {
            setErrorText('')
            setText(event.target.value)
          }}
          className="field resize-y"
        />
      </label>
      {errorText && <p className="text-xs leading-5 text-red-300">{errorText}</p>}
      <div className="flex items-center gap-2 pt-1">
        <button type="submit" className="btn btn-solid btn-lg press">
          {texts.save}
        </button>
        {saved && (
          <button
            type="button"
            onClick={() => void remove()}
            className="press ml-auto rounded-full px-4 py-2 text-red-300 hover:bg-white/10"
          >
            {texts.remove}
          </button>
        )}
      </div>
    </form>
  )
}
