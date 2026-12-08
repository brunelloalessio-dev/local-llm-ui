import type { ReactNode } from 'react'
import { ChoiceNameContext } from '../common/choiceName'

/**
 * A drop-down of the form with its name above, as wide as the sheet.
 *
 * @param props.label name of the choice, shown and read aloud
 * @param props.children the drop-down
 * @returns the labelled block
 */
export function ChoiceField({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <span className="mb-1 block text-xs text-white/50">{label}</span>
      <ChoiceNameContext.Provider value={{ label, wide: true }}>{children}</ChoiceNameContext.Provider>
    </div>
  )
}
