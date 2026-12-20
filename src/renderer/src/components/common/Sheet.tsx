import type { ReactNode } from 'react'
import { useWideScreen } from '../../app/useWideScreen'
import { useCloseSheet } from './closeSheet'
import { useLanguage } from '../../language'
import { DrawerSheet } from './DrawerSheet'
import { Modal } from './Modal'

/**
 * The sheet that opens over the chat: from the bottom on the phone, where it also closes when pulled down,
 * centred on the computer. It closes with the button, Escape or a click outside, in the way `useCloseSheet` says.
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
  const centred = useWideScreen(640)
  const content = (
    <>
      <div className="mb-4 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-lg font-semibold">{title}</h2>
          {subtitle && <p className="text-sm text-white/70">{subtitle}</p>}
        </div>
        <button
          type="button"
          onClick={onClose}
          className="min-h-9 py-1 rounded-lg px-2 text-sm text-white hover:bg-white/10"
        >
          {label}
        </button>
      </div>
      {children}
    </>
  )
  if (!centred)
    return (
      <DrawerSheet label={title} onClose={onClose}>
        <div className="min-h-0 overflow-y-auto px-5 pb-5 pt-2">{content}</div>
      </DrawerSheet>
    )
  return (
    <div className="sheet-shade fixed inset-0 z-40 flex items-center justify-center bg-black/70 p-6">
      <Modal label={title} onClose={onClose}>
        <div className="sheet-panel app-no-drag max-h-[min(680px,92dvh)] w-full max-w-lg overflow-y-auto rounded-2xl border border-white/10 bg-raised p-5 shadow-2xl">
          {content}
        </div>
      </Modal>
    </div>
  )
}
