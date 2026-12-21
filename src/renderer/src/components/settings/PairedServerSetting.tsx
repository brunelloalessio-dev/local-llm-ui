import { useEffect, useState } from 'react'
import type { PairedServer } from '../../../../shared/devices'
import { useLanguage } from '../../language'
import { SettingsBlock } from './SettingsBlock'
import { SettingsGroup } from './SettingsGroup'

/**
 * «Use the Fioca of another computer»: address and code to pair with it, then the button that opens it in a window of
 * its own. No props. ! Only in the window: the key stays in the main process.
 *
 * @returns the group
 */
export function PairedServerSetting() {
  const words = useLanguage().testi.devices
  const [server, setServer] = useState<PairedServer | null>(null)
  const [typed, setTyped] = useState({ address: '', code: '' })
  const [problem, setProblem] = useState<keyof typeof words.problems | null>(null)
  const [busy, setBusy] = useState(false)
  const api = window.lume.paired
  useEffect(() => void api?.read().then(setServer), [api])
  if (!api) return null

  /** Sends the code. */
  async function pair() {
    setBusy(true)
    const result = await api!.pair(typed.address, typed.code).catch(() => ({ problem: 'silent' as const }))
    setBusy(false)
    if ('problem' in result) return setProblem(result.problem)
    setProblem(null)
    setServer(result.server)
    setTyped({ address: '', code: '' })
  }

  /** Opens the other computer, or says why not. */
  async function open() {
    setBusy(true)
    const wrong = await api!.open().catch(() => 'silent' as const)
    setBusy(false)
    setProblem(wrong && wrong !== 'none' ? wrong : null)
  }

  return (
    <SettingsBlock title={words.other.title}>
      <SettingsGroup>
        <p className="text-xs text-white/70">{words.other.note}</p>
        {server ? (
          <>
            <p className="text-sm">{words.other.paired(server.address)}</p>
            <p className="text-xs text-white/70">{words.mark(server.mark)}</p>
            <div className="flex flex-wrap gap-2">
              <button type="button" className="btn btn-outline" disabled={busy} onClick={() => void open()}>
                {words.other.open}
              </button>
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => {
                  setProblem(null)
                  void api.forget().then(() => setServer(null))
                }}
              >
                {words.other.forget}
              </button>
            </div>
          </>
        ) : (
          <div className="flex flex-wrap gap-2">
            <input
              className="field min-w-0 flex-1"
              aria-label={words.address}
              placeholder="192.168.1.20:8788"
              spellCheck={false}
              value={typed.address}
              onChange={(event) => setTyped({ ...typed, address: event.target.value })}
            />
            <input
              className="field w-28"
              aria-label={words.code}
              placeholder="123 456"
              inputMode="numeric"
              autoComplete="off"
              value={typed.code}
              onChange={(event) => setTyped({ ...typed, code: event.target.value })}
            />
            <button type="button" className="btn btn-outline" disabled={busy} onClick={() => void pair()}>
              {words.other.pair}
            </button>
          </div>
        )}
        {problem && (
          <p role="alert" className="text-xs text-red-300">
            {words.problems[problem]}
          </p>
        )}
      </SettingsGroup>
    </SettingsBlock>
  )
}
