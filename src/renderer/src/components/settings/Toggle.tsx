import type { ReactNode } from 'react'
import { SettingRow } from './SettingRow'

/**
 * A setting that is on or off: a row with a switch. Clicking anywhere on the row flips it.
 *
 * @param props.name name of the setting
 * @param props.note explanation under the name
 * @param props.children the `Switch`
 * @returns the row
 */
export function Toggle({ name, note, children }: { name: string; note?: string; children: ReactNode }) {
  return (
    <label className="block cursor-pointer">
      <SettingRow name={name} note={note}>
        {children}
      </SettingRow>
    </label>
  )
}
