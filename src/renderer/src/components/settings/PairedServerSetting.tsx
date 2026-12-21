import { useEffect, useState } from 'react'
import type { PairedServer } from '../../../../shared/devices'
import { useLanguage } from '../../language'
import { PairForm } from './PairForm'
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
  const [problem, setProblem] = useState<keyof typeof words.problems | null>(null)
  const [busy, setBusy] = useState(false)
  const api = window.lume.paired
  useEffect(() => void api?.read().then(setServer), [api])
  if (!api) return null

  /** Sends the code. */
  async function pair(address: string, code: string) {
    setBusy(true)
    const result = await api!.pair(address, code).catch(() => ({ problem: 'silent' as const }))
    setBusy(false)
    if ('problem' in result) return setProblem(result.problem)
    setProblem(null)
    setServer(result.server)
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
        <div className="space-y-3 px-4 py-3">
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
            <PairForm busy={busy} onPair={(address, code) => void pair(address, code)} />
          )}
          {problem && (
            <p role="alert" className="text-xs text-red-300">
              {words.problems[problem]}
            </p>
          )}
        </div>
      </SettingsGroup>
    </SettingsBlock>
  )
}
