import { createPortal } from 'react-dom'
import { commitCommands } from '../../../../shared/workSave'
import { COMMIT_BODY_MAX } from '../../../../shared/limits'
import { useLanguage } from '../../language'
import { Modal } from '../common/Modal'
import { useSaveWork } from './useSaveWork'

/**
 * «Save the work»: the files that go into the commit (ticked), the ones kept out because they look like
 * secrets, the message the model proposed (editable), and the whole command before the click.
 * Proposal A of 17/12/2026: a window, with the command always in sight before the click.
 *
 * @param props.conversationId the coding chat
 * @param props.onClose closes the window
 * @returns the window, drawn at the end of the page
 */
export function SaveWorkSheet({ conversationId, onClose }: { conversationId: string; onClose: () => void }) {
  const words = useLanguage().testi.coding.saveWork
  const { save, ticked, tick, message, setMessage, problem, state, commit } = useSaveWork(conversationId)
  const ready = state === 'ready' && ticked.length > 0 && message.trim().length > 0
  return createPortal(
    <div className="sheet-shade fixed inset-0 z-60 flex items-end justify-center bg-black/70 p-3 sm:items-center sm:p-6">
      <Modal label={words.title} onClose={onClose}>
        <div className="sheet-panel app-no-drag max-h-[min(680px,92dvh)] w-full max-w-lg overflow-y-auto rounded-t-3xl border border-white/10 bg-raised p-5 shadow-2xl sm:rounded-2xl">
          <h2 className="mb-1 text-lg font-semibold">{words.title}</h2>
          <p className="mb-3 text-xs text-white/70">{state === 'done' ? words.done : words.note}</p>
          {state === 'reading' && !problem && <p className="text-sm">{words.reading}</p>}
          {save && state !== 'done' && (
            <>
              <p className="text-xs text-white/70">{words.files}</p>
              {save.files.map((path) => (
                <label key={path} className="flex min-h-9 items-center gap-3 text-sm">
                  <input
                    type="checkbox"
                    className="size-4 shrink-0"
                    checked={ticked.includes(path)}
                    onChange={(event) => tick(path, event.target.checked)}
                  />
                  <span className="min-w-0 flex-1 truncate font-mono text-code">{path}</span>
                </label>
              ))}
              {save.secrets.map((path) => (
                <p key={path} className="py-1 text-xs text-amber-100/80">
                  {words.secret(path)}
                </p>
              ))}
              <label className="mt-3 block text-xs text-white/70" htmlFor="save-work-message">
                {words.message}
              </label>
              <textarea
                id="save-work-message"
                className="field mt-1 w-full resize-y"
                rows={3}
                maxLength={COMMIT_BODY_MAX}
                value={message}
                onChange={(event) => setMessage(event.target.value)}
              />
              <p className="mt-3 text-xs text-white/70">{words.command}</p>
              <pre className="mt-1 whitespace-pre-wrap break-all rounded-lg bg-white/5 p-2 font-mono text-code">
                {commitCommands({ files: ticked, message: message.trim() }).join('\n')}
              </pre>
            </>
          )}
          {problem && <p className="mt-2 text-xs text-red-300">{problem}</p>}
          <div className="mt-4 flex flex-wrap justify-end gap-2">
            <button type="button" className="btn btn-outline" onClick={onClose}>
              {state === 'done' ? words.close : words.cancel}
            </button>
            {state !== 'done' && save && (
              <button type="button" className="btn btn-solid" disabled={!ready} onClick={() => void commit()}>
                {words.commit}
              </button>
            )}
          </div>
        </div>
      </Modal>
    </div>,
    document.body
  )
}
