import { useCallback, useEffect, useState } from 'react'
import type { ModelList, SetupState } from '../../../../shared/setupTypes'

/** How often the progress is read while a model downloads, in milliseconds. */
const PROGRESS_EVERY_MS = 800

/**
 * What «Download a model» needs from the computer: the suggested model and the one downloading
 * (from the setup), and the memory and free space (from the model list). While a download runs, the
 * progress is read again every moment. Window only: `preparazione` does not exist on the phone.
 *
 * @returns the state, the download in progress, and how to start or stop one
 */
export function useModelDownload() {
  const [state, setState] = useState<SetupState | null>(null)
  const [models, setModels] = useState<ModelList | null>(null)
  const setup = window.lume.preparazione
  const read = useCallback(async () => {
    const next = await setup?.stato().catch(() => null)
    if (next) setState(next)
    return next ?? null
  }, [setup])
  const download = state?.scaricamento ?? null
  const running = Boolean(download && !download.finito && !download.errore)

  // The first reading, once the sheet opens.
  useEffect(() => {
    let open = true
    void setup
      ?.stato()
      .then((next) => open && setState(next))
      .catch(() => undefined)
    void setup
      ?.modelli()
      .then((next) => open && setModels(next))
      .catch(() => undefined)
    return () => {
      open = false
    }
  }, [setup])

  useEffect(() => {
    if (!running) return
    const timer = window.setInterval(() => void read(), PROGRESS_EVERY_MS)
    return () => window.clearInterval(timer)
  }, [running, read])

  return {
    state,
    models,
    download,
    running,
    /**
     * Starts downloading a model, without making it the model of new chats.
     *
     * @returns the name of the model downloading now: another one when that one was already running
     */
    start: async (name: string) => {
      await setup?.scarica(name, true)
      return (await read())?.scaricamento?.nome ?? ''
    },
    /** Stops the download in progress. */
    stop: async () => {
      await setup?.ferma()
      await read()
    }
  }
}
