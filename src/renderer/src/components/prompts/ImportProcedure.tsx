import { useRef, useState } from 'react'
import { readProcedureFile } from '../../../../shared/procedureFile'
import { useLanguage } from '../../language'
import { newId } from '../../newId'
import { usePrompts } from './promptsState'

/**
 * The «Import a file» button of the library: reads a Markdown file with a header (like a `SKILL.md`),
 * saves it as a new procedure and says what happened. Only the text is read: nothing in it is run.
 * No props: it reads `usePrompts`.
 *
 * @returns the button, hidden file field and the line with the result
 */
export function ImportProcedure() {
  const texts = useLanguage().testi.prompts
  const { onState } = usePrompts()
  const field = useRef<HTMLInputElement>(null)
  const [message, setMessage] = useState('')

  /**
   * Reads the chosen file and saves it as a procedure.
   *
   * @param file the file picked, if any
   */
  async function load(file: File | undefined) {
    if (!file) return
    const read = readProcedureFile(await file.text())
    if (!read.ok) return setMessage(read.why === 'long' ? texts.importLong : texts.importEmpty)
    try {
      const result = await window.lume.salvaPrompt({
        id: newId(),
        nome: read.nome,
        testo: read.testo,
        procedure: true,
        description: read.description
      })
      onState(result.state)
      setMessage(result.ok ? texts.importDone : result.errore || texts.failed)
    } catch (error) {
      setMessage(error instanceof Error ? error.message : texts.unreachable)
    }
  }

  return (
    <div className="space-y-1">
      <input
        ref={field}
        type="file"
        accept=".md,.markdown,.txt,text/markdown,text/plain"
        className="hidden"
        onChange={(event) => {
          void load(event.target.files?.[0])
          // Lets the same file be picked again.
          event.target.value = ''
        }}
      />
      <button
        type="button"
        onClick={() => {
          setMessage('')
          field.current?.click()
        }}
        className="min-h-9 py-1 text-sm press w-full rounded-full border border-white/20 hover:bg-white/10"
      >
        {texts.importFile}
      </button>
      {message && <p className="px-2 text-xs leading-5 text-white/70">{message}</p>}
    </div>
  )
}
