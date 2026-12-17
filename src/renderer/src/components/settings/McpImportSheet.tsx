import { useState } from 'react'
import { createPortal } from 'react-dom'
import type { McpImportOffer } from '../../../../shared/mcp'
import { useLanguage } from '../../language'
import { Modal } from '../common/Modal'
import { useMcpList } from './mcpList'

/**
 * The window that lists the programs found in the configuration file of Claude Desktop or Cursor, to tick.
 * Only names come here; the commands stay on the computer. Programs that need a key or are remote are listed
 * with the reason, not offered.
 *
 * @param props.offer what the computer found
 * @param props.onClose closes the window
 * @returns the window, drawn at the end of the page
 */
export function McpImportSheet({ offer, onClose }: { offer: McpImportOffer; onClose: () => void }) {
  const words = useLanguage().testi.tools
  const { change } = useMcpList()
  const [ticked, setTicked] = useState<string[]>(() =>
    offer.found.filter((item) => !item.already).map((item) => item.name)
  )
  const reasons = { env: words.importSkipEnv, remote: words.importSkipRemote, invalid: words.importSkipInvalid }

  /** Adds the ticked programs and closes when it worked. */
  async function add() {
    if (await change(() => window.lume.mcp!.importAdd(ticked))) onClose()
  }

  const empty = !offer.found.length && !offer.skipped.length
  return createPortal(
    <div className="sheet-shade fixed inset-0 z-60 flex items-end justify-center bg-black/70 p-3 sm:items-center sm:p-6">
      <Modal label={words.importTitle} onClose={onClose}>
        <div className="sheet-panel app-no-drag max-h-[min(680px,92dvh)] w-full max-w-lg overflow-y-auto rounded-t-3xl border border-white/10 bg-raised p-5 shadow-2xl sm:rounded-2xl">
          <h2 className="mb-1 text-lg font-semibold">{words.importTitle}</h2>
          <p className="mb-3 text-xs text-white/70">{empty ? words.importNone : words.importFrom(offer.from)}</p>
          {offer.found.map((item) => (
            <label key={item.name} className="flex min-h-9 items-center gap-3 text-sm">
              <input
                type="checkbox"
                className="size-4 shrink-0"
                disabled={item.already}
                checked={ticked.includes(item.name)}
                onChange={(event) =>
                  setTicked((now) =>
                    event.target.checked ? [...now, item.name] : now.filter((name) => name !== item.name)
                  )
                }
              />
              <span className="min-w-0 flex-1 truncate">{item.name}</span>
              {item.already && <span className="text-xs text-white/70">{words.importAlready}</span>}
            </label>
          ))}
          {offer.skipped.map((item) => (
            <p key={item.name} className="py-1 text-xs text-white/70">
              {`${item.name}: ${reasons[item.reason]}`}
            </p>
          ))}
          {!empty && <p className="mt-3 text-xs leading-5 text-white/70">{words.importNote}</p>}
          <div className="mt-4 flex flex-wrap justify-end gap-2">
            <button type="button" className="btn btn-outline" onClick={onClose}>
              {words.importClose}
            </button>
            {offer.found.length > 0 && (
              <button type="button" className="btn btn-solid" disabled={!ticked.length} onClick={() => void add()}>
                {words.importAddN(ticked.length)}
              </button>
            )}
          </div>
        </div>
      </Modal>
    </div>,
    document.body
  )
}
