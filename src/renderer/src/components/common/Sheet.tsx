import { useEffect, useRef, type ReactNode } from 'react'
import { useCloseSheet } from './closeSheet'
import { useLanguage } from '../../language'

/**
 * The sheet that opens over the chat: from the bottom on the phone, centred on the computer.
 * It closes with the button, Escape or a click outside, in the way `useCloseSheet` says.
 *
 * ! The class sheet-panel tells the chat that a sheet is open, so its find shortcut stays off.
 *
 * @param props.title heading of the sheet
 * @param props.subtitle line under the heading
 * @param props.children its content
 * @returns the shade and the dialog
 */
export function Sheet({ title, subtitle, children }: { title: string; subtitle?: string; children: ReactNode }) {
  const onClose = useCloseSheet()
  const label = useLanguage().testi.setup.close
  // A ref keeps the latest onClose without adding the key listener again at every render.
  const close = useRef(onClose)
  close.current = onClose

  useEffect(() => {
    /**
     * Closes on Escape, unless something inside has already used the key.
     *
     * @param event the key pressed
     */
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !event.defaultPrevented) close.current()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  return (
    <div
      className="sheet-shade fixed inset-0 z-40 flex items-end justify-center bg-black/70 p-3 sm:items-center sm:p-6"
      onMouseDown={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="sheet-panel app-no-drag max-h-[min(680px,92dvh)] w-full max-w-lg overflow-y-auto rounded-t-3xl border border-white/10 bg-[#141414] p-5 shadow-2xl sm:rounded-2xl"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="mb-2 flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="text-lg font-semibold">{title}</h2>
            {subtitle && <p className="text-sm text-white/55">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg px-2 py-1 text-sm text-white/60 hover:bg-white/10"
          >
            {label}
          </button>
        </div>
        {children}
      </div>
    </div>
  )
}
