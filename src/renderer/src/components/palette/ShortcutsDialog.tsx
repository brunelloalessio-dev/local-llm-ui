import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { useLanguage } from '../../language'
import { isScreenLocked } from '../common/screenLock'
import { Modal } from '../common/Modal'

/** Sent on `window` to open the list without the key (the palette command uses it). */
export const OPEN_SHORTCUTS_EVENT = 'fioca-open-shortcuts'

/**
 * Whether the key was pressed while writing: then «?» is a letter, not a request.
 *
 * @param target where the key went
 * @returns true for a field, a text area or an editable element
 */
function isWriting(target: EventTarget | null): boolean {
  return target instanceof HTMLElement && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName))
}

/**
 * The list of keyboard shortcuts: «?» outside a field, or the command in the palette, opens it.
 * It draws on the body, like the palette. With no props.
 *
 * @returns the list while open, nothing otherwise
 */
export function ShortcutsDialog() {
  const labels = useLanguage().testi.palette.scorciatoie
  const [open, setOpen] = useState(false)

  useEffect(() => {
    /** Opens on «?»; never while writing or over another sheet. */
    const onKey = (event: KeyboardEvent) => {
      if (event.key === '?' && !event.metaKey && !event.ctrlKey && !isWriting(event.target)) {
        if (isScreenLocked() || document.querySelector('.sheet-panel')) return
        event.preventDefault()
        setOpen(true)
      }
    }
    /** Opens the dialog when asked from elsewhere. */
    const onAsk = () => setOpen(true)
    window.addEventListener('keydown', onKey)
    window.addEventListener(OPEN_SHORTCUTS_EVENT, onAsk)
    return () => {
      window.removeEventListener('keydown', onKey)
      window.removeEventListener(OPEN_SHORTCUTS_EVENT, onAsk)
    }
  }, [])

  if (!open) return null
  const mod = /Mac|iPhone|iPad/.test(navigator.platform) ? '⌘' : 'Ctrl'
  return createPortal(
    <div className="sheet-shade fixed inset-0 z-50 flex items-start justify-center bg-black/60 p-3 pt-[12vh] sm:p-6 sm:pt-[14vh]">
      <Modal label={labels.titolo} onClose={() => setOpen(false)}>
        <div className="app-no-drag w-full max-w-md overflow-hidden rounded-2xl border border-white/10 bg-raised p-4 shadow-2xl">
          <h2 className="mb-3 text-base font-medium text-white">{labels.titolo}</h2>
          <dl className="space-y-2 text-sm">
            {labels.righe
              // ⌘N and ⌘, belong to the app's menu: in a browser they would open a new window instead.
              .filter((row) => !('windowOnly' in row) || window.lume.kind !== 'remote')
              .map((row) => (
                <div key={row.tasti} className="flex items-baseline justify-between gap-4">
                  <dt className="min-w-0 text-white/70">{row.testo}</dt>
                  <dd className="shrink-0 rounded-md bg-white/10 px-2 py-0.5 text-xs text-white">
                    {row.tasti.replace('Mod', mod)}
                  </dd>
                </div>
              ))}
          </dl>
          <button
            type="button"
            autoFocus
            onClick={() => setOpen(false)}
            className="btn btn-outline btn-lg press mt-4 w-full"
          >
            {labels.chiudi}
          </button>
        </div>
      </Modal>
    </div>,
    document.body
  )
}
