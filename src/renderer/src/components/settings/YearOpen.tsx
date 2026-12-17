import { useState } from 'react'
import { currentYear } from '../../../../shared/yearSummary'
import { useLanguage } from '../../language'
import { SettingsGroup } from './SettingsGroup'
import { YearSheet } from './YearSheet'

/**
 * «Your year with Fioca» in Settings › Data: a button that opens the counts of the year. No props.
 *
 * @returns the block
 */
export function YearOpen() {
  const words = useLanguage().testi.year
  const [open, setOpen] = useState(false)
  return (
    <SettingsGroup>
      <div className="flex items-center justify-between gap-3 px-4 py-3">
        <span>{words.title(currentYear())}</span>
        <button type="button" onClick={() => setOpen(true)} className="btn btn-outline shrink-0">
          {words.open}
        </button>
      </div>
      {open && <YearSheet onClose={() => setOpen(false)} />}
    </SettingsGroup>
  )
}
