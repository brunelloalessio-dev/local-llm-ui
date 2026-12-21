import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { PDF_PASSWORD_MAX } from '../../../../shared/limits'
import { useLanguage } from '../../language'
import { askPdfPassword, usePasswordAsked } from '../../pdfPassword'
import { Modal } from '../common/Modal'

/**
 * Asks for the password of a PDF, over whatever is open, when one of them turns out to be locked. With no props.
 *
 * @returns the small window with the field, or nothing
 */
export function PdfPasswordSheet() {
  const asked = usePasswordAsked()
  const labels = useLanguage().testi.pdfPassword
  const [password, setPassword] = useState('')

  // The files of a project are opened by the main process, which asks through here.
  useEffect(
    () =>
      window.lume.pdfPassword?.onAsk(({ id, name, wrong }) => {
        void askPdfPassword(name, wrong).then((given) => window.lume.pdfPassword?.answer(id, given))
      }),
    []
  )

  if (!asked) return null
  /** Gives the answer and forgets what was typed. */
  const answer = (given: string | null) => {
    setPassword('')
    asked.answer(given)
  }
  return createPortal(
    <div className="sheet-shade fixed inset-0 z-[60] flex items-center justify-center bg-black/70 p-4">
      <Modal label={labels.title} onClose={() => answer(null)}>
        <form
          className="sheet-panel app-no-drag w-full max-w-sm rounded-2xl border border-white/10 bg-raised p-5 text-white shadow-2xl"
          onSubmit={(event) => {
            event.preventDefault()
            if (password) answer(password)
          }}
        >
          <h2 className="text-lg font-semibold">{labels.title}</h2>
          <p className="mb-4 truncate text-sm text-white/70">{asked.name}</p>
          <label className="block space-y-1">
            <span className="text-xs text-white/70">{labels.field}</span>
            <input
              autoFocus
              type="password"
              // ! Not a password of a site: neither the browser nor the Keychain should offer to keep it.
              autoComplete="off"
              className="field"
              value={password}
              maxLength={PDF_PASSWORD_MAX}
              onChange={(event) => setPassword(event.target.value)}
            />
          </label>
          {asked.wrong && (
            <p role="alert" className="mt-2 text-sm text-red-300">
              {labels.wrong}
            </p>
          )}
          <p className="mt-2 text-xs text-white/70">{labels.note}</p>
          <div className="mt-4 flex justify-end gap-2">
            <button type="button" className="btn btn-ghost" onClick={() => answer(null)}>
              {labels.leave}
            </button>
            <button type="submit" className="btn btn-solid" disabled={!password}>
              {labels.open}
            </button>
          </div>
        </form>
      </Modal>
    </div>,
    document.body
  )
}
