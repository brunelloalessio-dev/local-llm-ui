import { closeSheet, useOpenSheet } from './sheetStore'
import { SheetEditor } from './SheetEditor'

/**
 * «Open as sheet»: the table opened by `openSheet` on the whole screen. A new opening starts from the table
 * again. No props: it reads the open sheet from `sheetStore`.
 *
 * @returns the screen, or nothing when no sheet is open
 */
export function SheetScreen() {
  const sheet = useOpenSheet()
  if (!sheet) return null
  return <SheetEditor key={sheet.id} sheet={sheet} onClose={closeSheet} />
}
