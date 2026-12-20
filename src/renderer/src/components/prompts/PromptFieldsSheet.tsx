import { useState } from 'react'
import { createPortal } from 'react-dom'
import { fieldsComplete, fieldsMessage, fillFields, promptFields } from '../../../../shared/promptFields'
import { PROMPT_FIELD_VALUE_MAX } from '../../../../shared/limits'
import { useLanguage } from '../../language'
import { useMessageBox } from '../chat/conversation'
import { Modal } from '../common/Modal'
import { askFields, useAskedFields } from './promptFieldsStore'

/**
 * The small form of a saved request with blanks such as `{cliente}`: one field per blank, then «Send».
 * An instruction goes with its blanks filled; a procedure goes with one line per value, and is followed.
 * Proposal A of 17/12/2026: a window, rising from the bottom on the phone.
 *
 * @returns the form while a request waits for its values, or nothing
 */
export function PromptFieldsSheet() {
  const prompt = useAskedFields()
  const words = useLanguage().testi.prompts
  const { onSend } = useMessageBox()
  const [values, setValues] = useState<Record<string, string>>({})
  // The request the values belong to: another one opened meanwhile starts with empty fields.
  const [forId, setForId] = useState('')
  if (prompt && prompt.id !== forId) {
    setForId(prompt.id)
    setValues({})
  }
  if (!prompt) return null
  const fields = promptFields(prompt.testo)
  const ready = fieldsComplete(fields, values)

  /** Closes the form and forgets what was typed. */
  function close() {
    setValues({})
    setForId('')
    askFields(null)
  }

  /** Sends the request with the values. */
  function send() {
    if (!prompt || !ready) return
    if (prompt.procedure) onSend(fieldsMessage(fields, values), { id: prompt.id, nome: prompt.nome })
    else onSend(fillFields(prompt.testo, values))
    close()
  }

  return createPortal(
    <div className="sheet-shade fixed inset-0 z-60 flex items-end justify-center bg-black/70 p-3 sm:items-center sm:p-6">
      <Modal label={prompt.nome} onClose={close}>
        <form
          className="sheet-panel app-no-drag max-h-[min(680px,92dvh)] w-full max-w-lg overflow-y-auto rounded-t-3xl border border-white/10 bg-raised p-5 shadow-2xl sm:rounded-2xl"
          onSubmit={(event) => {
            event.preventDefault()
            send()
          }}
        >
          <h2 className="mb-1 text-lg font-semibold">{prompt.nome}</h2>
          <p className="mb-3 text-xs text-white/70">{words.fieldsNote}</p>
          <div className="space-y-3">
            {fields.map((name, index) => (
              <label key={name} className="block text-sm">
                <span className="mb-1 block">{name}</span>
                <input
                  className="field w-full"
                  autoFocus={index === 0}
                  maxLength={PROMPT_FIELD_VALUE_MAX}
                  value={values[name] ?? ''}
                  onChange={(event) => setValues((now) => ({ ...now, [name]: event.target.value }))}
                />
              </label>
            ))}
          </div>
          <div className="mt-4 flex flex-wrap justify-end gap-2">
            <button type="button" className="btn btn-outline" onClick={close}>
              {words.fieldsCancel}
            </button>
            <button type="submit" className="btn btn-solid" disabled={!ready}>
              {words.fieldsSend}
            </button>
          </div>
        </form>
      </Modal>
    </div>,
    document.body
  )
}
