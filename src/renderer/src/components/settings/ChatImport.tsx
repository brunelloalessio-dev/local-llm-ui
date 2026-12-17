import { useState } from 'react'
import { useLanguage } from '../../language'
import { SettingsGroup } from './SettingsGroup'

/**
 * «Import your chats» in Settings › Data: one button that reads the export of ChatGPT or Claude and brings the
 * chats into the project «Importate». Only in the computer's window, which can read files from its disk.
 * No props.
 *
 * @returns the block, or nothing on the phone
 */
export function ChatImport() {
  const words = useLanguage().testi.chatImport
  const [lines, setLines] = useState<string[]>([])
  const [working, setWorking] = useState(false)
  const run = window.lume.importChats
  if (!run) return null

  /** Asks for the file, imports and says how many chats came in and how many stayed out. */
  async function importAll() {
    if (!run) return
    setWorking(true)
    setLines([])
    const result = await run().catch(() => null)
    setWorking(false)
    if (result?.canceled) return
    if (!result) return setLines([words.failed])
    if (!result.ok || !result.source) return setLines([result.error ?? words.failed])
    setLines([
      words.done(words.source(result.source), result.added ?? 0),
      ...(result.already ? [words.already(result.already)] : []),
      ...(result.expired ? [words.expired(result.expired, result.days ?? 0)] : [])
    ])
  }

  return (
    <SettingsGroup>
      <div className="px-4 py-3">
        <span className="block">{words.title}</span>
        <p className="mb-2 text-xs leading-5 text-white/70">{words.note}</p>
        <button type="button" disabled={working} onClick={() => void importAll()} className="btn btn-outline">
          {working ? words.working : words.button}
        </button>
        {lines.length > 0 && (
          <div role="status" className="mt-2 space-y-1 text-xs text-white/70">
            {lines.map((line) => (
              <p key={line}>{line}</p>
            ))}
          </div>
        )}
      </div>
    </SettingsGroup>
  )
}
