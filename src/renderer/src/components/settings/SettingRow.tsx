import type { ReactNode } from 'react'
import { ChoiceNameContext } from '../common/choiceName'

/**
 * A setting with a small control: name on the left, control on the right.
 * A drop-down put there takes the name of the row as its own.
 *
 * @param props.name name of the setting
 * @param props.note explanation under the name
 * @param props.children the control
 * @returns the row
 */
export function SettingRow({ name, note, children }: { name: string; note?: string; children: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 px-4 py-3">
      <div className="min-w-0">
        <span className="block">{name}</span>
        {note && <p className="text-xs leading-5 text-white/45">{note}</p>}
      </div>
      <div className="shrink-0">
        <ChoiceNameContext.Provider value={{ label: name }}>{children}</ChoiceNameContext.Provider>
      </div>
    </div>
  )
}
