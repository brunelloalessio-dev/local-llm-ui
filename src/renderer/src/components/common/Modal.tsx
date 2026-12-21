import { useState, type ReactElement } from 'react'
import * as Dialog from '@radix-ui/react-dialog'
import { useScreenLocked } from './screenLock'

/**
 * What every sheet and window over the chat shares, from Radix Dialog: the keyboard stays inside,
 * Escape and a click outside close the topmost one, screen readers ignore the rest of the page and
 * the focus goes back to where it was. The look is all of the element inside.
 *
 * A text field with `data-escape-clears` gets its first Escape for emptying itself, the next one closes.
 *
 * ! While it is open the rest of the page takes no clicks. A floating notice that must stay usable
 * above it carries `pointer-events-auto` and `data-above-sheets`.
 * ! Under the lock screen it draws nothing: a dialog opened there would take the clicks from «Unlock».
 *
 * @param props.label name of the dialog, for screen readers
 * @param props.onClose closes it
 * @param props.children the panel; a single element that accepts a ref
 * @returns the panel, as a dialog
 */
export function Modal({ label, onClose, children }: { label: string; onClose: () => void; children: ReactElement }) {
  // Read at the first render, before anything inside takes the focus.
  const [opener] = useState(() => document.activeElement)
  if (useScreenLocked()) return null
  return (
    <Dialog.Root open onOpenChange={(open) => !open && onClose()}>
      <Dialog.Content
        asChild
        aria-label={label}
        // The panel itself takes the focus: on the phone a field would bring up the keyboard.
        onOpenAutoFocus={(event) => {
          event.preventDefault()
          ;(event.currentTarget as HTMLElement).focus()
        }}
        onCloseAutoFocus={(event) => {
          event.preventDefault()
          // ! It runs a moment later: whatever has taken the focus meanwhile keeps it.
          const free = !document.activeElement || document.activeElement === document.body
          if (free && opener instanceof HTMLElement && opener.isConnected) opener.focus()
        }}
        // A field marked `data-escape-clears` that holds text keeps the sheet open on Escape: the field empties itself first.
        onEscapeKeyDown={(event) => {
          // Something open inside the panel (the find bar of a document) closes before the panel does.
          if ((event.currentTarget as Element | null)?.querySelector?.('[data-escape-first]')) event.preventDefault()
          const field = event.target instanceof HTMLInputElement ? event.target : null
          if (field?.hasAttribute('data-escape-clears') && field.value) event.preventDefault()
          // A field inside `data-escape-keeps` (a cell being written in a sheet) takes Escape for itself.
          if (field?.closest('[data-escape-keeps]')) event.preventDefault()
        }}
        onPointerDownOutside={(event) => {
          if ((event.target as Element).closest('[data-above-sheets]')) event.preventDefault()
        }}
      >
        {children}
      </Dialog.Content>
    </Dialog.Root>
  )
}
