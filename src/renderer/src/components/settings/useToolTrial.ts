import { useState } from 'react'
import { useLanguage } from '../../language'
import { readTrials, saveTrial } from './trialMemory'

/**
 * The quick tool trial of one installed model, for its row in the Settings: starts it and says how it went.
 * Only in the computer's window, where the setup calls exist.
 *
 * @param model the name of the model
 * @returns whether it can be tried here, whether it is running, the line to show, the function that starts
 *   it, and when it was last tried here (0: never)
 */
export function useToolTrial(model: string) {
  const { lingua, testi } = useLanguage()
  const t = testi.impostazioni.modelli
  const [busy, setBusy] = useState(false)
  const [line, setLine] = useState('')
  const [failed, setFailed] = useState(false)
  // When this model was last tried here, kept across restarts.
  const [triedAt, setTriedAt] = useState(() => readTrials()[model]?.at ?? 0)
  const setup = window.lume.preparazione

  /** Runs the trial and keeps its outcome, or why it did not run. */
  async function start() {
    if (!setup?.provaStrumenti) return
    setBusy(true)
    setFailed(false)
    setLine(t.provando)
    try {
      const result = await setup.provaStrumenti(model)
      const now = Date.now()
      saveTrial(model, result, now)
      setTriedAt(now)
      const seconds = result.seconds.toLocaleString(lingua === 'it' ? 'it-IT' : 'en-US')
      setLine(t.provaEsito(result.right, result.total, result.acceptable, seconds))
    } catch (error) {
      setFailed(true)
      setLine(
        error instanceof Error
          ? error.message.replace(/^Error invoking remote method '[^']+': (Error: )?/, '')
          : String(error)
      )
    } finally {
      setBusy(false)
    }
  }

  return { available: Boolean(setup?.provaStrumenti), busy, line, failed, start, triedAt }
}
