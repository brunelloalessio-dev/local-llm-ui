import { useState, type ReactNode } from 'react'
import { Drawer } from 'vaul'
import { LeaveSheetContext, useSlideAway } from './leaveSheet'
import { useScreenLocked } from './screenLock'

/**
 * A sheet from the bottom of a phone that also closes when pulled down by its handle (vaul, on Radix Dialog
 * like `Modal`): the keyboard stays inside, Escape and a touch outside close it, the focus goes back.
 * It slides away before it closes. The look of the panel is here; the content brings its own height and layout.
 *
 * ! The class sheet-panel tells the chat that a sheet is open, so its find shortcut stays off.
 * ! Under the lock screen it draws nothing, as `Modal`.
 *
 * @param props.label name of the sheet, for screen readers
 * @param props.onClose closes it
 * @param props.children what the sheet holds
 * @returns the shade and the sheet
 */
export function DrawerSheet({ label, onClose, children }: { label: string; onClose: () => void; children: ReactNode }) {
  const [opener] = useState(() => document.activeElement)
  const { open, leave } = useSlideAway(onClose)
  if (useScreenLocked()) return null
  return (
    <Drawer.Root open={open} onOpenChange={(next) => !next && leave()}>
      <Drawer.Portal>
        <Drawer.Overlay className="sheet-shade fixed inset-0 z-40 bg-black/70" />
        <Drawer.Content
          aria-label={label}
          aria-describedby={undefined}
          // The panel itself takes the focus: on the phone a field would bring up the keyboard.
          onOpenAutoFocus={(event) => {
            event.preventDefault()
            ;(event.currentTarget as HTMLElement).focus()
          }}
          onCloseAutoFocus={(event) => {
            event.preventDefault()
            // ! Whatever has taken the focus meanwhile keeps it, as in `Modal`.
            const free = !document.activeElement || document.activeElement === document.body
            if (free && opener instanceof HTMLElement && opener.isConnected) opener.focus()
          }}
          onEscapeKeyDown={(event) => {
            const field = event.target instanceof HTMLInputElement ? event.target : null
            if (field?.hasAttribute('data-escape-clears') && field.value) event.preventDefault()
            if (field?.closest('[data-escape-keeps]')) event.preventDefault()
          }}
          onPointerDownOutside={(event) => {
            if ((event.target as Element).closest('[data-above-sheets]')) event.preventDefault()
          }}
          className="sheet-panel app-no-drag fixed inset-x-0 bottom-0 z-50 mx-auto flex max-h-[92dvh] w-full max-w-lg flex-col rounded-t-3xl border border-white/10 bg-raised pb-[env(safe-area-inset-bottom)] shadow-2xl outline-none"
        >
          <Drawer.Title className="sr-only">{label}</Drawer.Title>
          <Drawer.Handle className="drawer-handle" />
          <LeaveSheetContext.Provider value={leave}>{children}</LeaveSheetContext.Provider>
        </Drawer.Content>
      </Drawer.Portal>
    </Drawer.Root>
  )
}
