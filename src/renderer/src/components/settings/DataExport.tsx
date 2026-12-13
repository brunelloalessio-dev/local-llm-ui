import { useState } from 'react'
import { useLanguage } from '../../language'
import { SettingsGroup } from './SettingsGroup'

/**
 * «Export my data» in Settings › Data: one button that writes a readable folder with every chat,
 * project, prompt and automation. Only in the computer's window, which can write on its disk.
 * No props.
 *
 * @returns the block, or nothing on the phone
 */
export function DataExport() {
  const words = useLanguage().testi.dataExport
  const [done, setDone] = useState('')
  const [working, setWorking] = useState(false)
  const run = window.lume.exportMyData
  if (!run) return null

  /** Asks for the place, writes the folder and says where it went. */
  async function exportAll() {
    if (!run) return
    setWorking(true)
    setDone('')
    const result = await run()
    setWorking(false)
    if (result.canceled) return
    setDone(result.ok && result.path ? words.done(result.path) : words.failed)
  }

  return (
    <SettingsGroup>
      <div className="px-4 py-3">
        <span className="block">{words.title}</span>
        <p className="mb-2 text-xs leading-5 text-white/70">{words.note}</p>
        <button type="button" disabled={working} onClick={() => void exportAll()} className="btn btn-outline">
          {words.button}
        </button>
        {done && <p className="selezionabile mt-2 break-all text-xs text-white/70">{done}</p>}
      </div>
    </SettingsGroup>
  )
}
