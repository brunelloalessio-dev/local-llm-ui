import { useCallback, useEffect, useState } from 'react'
import type { RemoteInfo, SetupState, TrialResult } from '../../../../shared/types'
import { useOnChange } from '../common/useOnChange'

/**
 * The checklist's state: what the computer reported, the test answer, and the buttons in progress.
 *
 * @returns the state and the actions the rows call
 */
export function useSetupChecklist() {
  const api = window.lume.preparazione!
  const [data, setData] = useState<SetupState | null>(null)
  const [network, setNetwork] = useState<RemoteInfo | null>(null)
  const [trial, setTrial] = useState<TrialResult | null>(null)
  const [trying, setTrying] = useState(false)
  const [installing, setInstalling] = useState(false)
  const [checking, setChecking] = useState(false)
  const [phoneOpen, setPhoneOpen] = useState(false)

  /**
   * Reads the state of the setup. A failed read is ignored: the next round tries again.
   *
   * @param recheck - true to check everything again instead of using what is already known
   * @returns the promise of the read
   */
  const read = useCallback(
    (recheck = false) =>
      api
        .stato(recheck)
        .then((state) => {
          setData(state)
          // The port and the home address. A failure here still leaves the rest of the list.
          return window.lume.remoteInfo?.().then(setNetwork)
        })
        .catch(() => undefined),
    [api]
  )

  const download = data?.scaricamento
  const downloading = Boolean(download && !download.finito && !download.errore)

  useEffect(() => {
    void read(true)
  }, [read])

  // Faster while downloading, so the progress bar moves.
  useEffect(() => {
    const timer = window.setInterval(() => void read(), downloading ? 800 : 3000)
    return () => window.clearInterval(timer)
  }, [read, downloading])

  // With another model the earlier test says nothing any more.
  useOnChange(data?.modello ?? '', () => setTrial(null))

  return {
    data,
    network,
    download,
    downloading,
    trial,
    trying,
    installing,
    checking,
    phoneOpen,
    read,
    tryReply: () => void runTrial(api, setTrying, setTrial, read),
    chooseModel: (name: string) => void api.usa(name).then(() => read()),
    prepareSearch: () => {
      setInstalling(true)
      void api.preparaRicerca().finally(() => {
        setInstalling(false)
        void read()
      })
    },
    togglePhone: () => setPhoneOpen((open) => !open),
    recheck: () => {
      setChecking(true)
      void read(true).finally(() => setChecking(false))
    }
  }
}

/**
 * Asks the model for a short answer and keeps the outcome, errors included.
 *
 * @param api - the setup operations, only in the window
 * @param setTrying - whether the test is running
 * @param setTrial - where the outcome is kept
 * @param read - reads the setup again afterwards
 * @returns nothing
 */
async function runTrial(
  api: NonNullable<typeof window.lume.preparazione>,
  setTrying: (trying: boolean) => void,
  setTrial: (trial: TrialResult | null) => void,
  read: () => void
): Promise<void> {
  setTrying(true)
  setTrial(null)
  try {
    setTrial(await api.prova())
  } catch (error) {
    setTrial({ ok: false, secondi: 0, errore: error instanceof Error ? error.message : String(error) })
  } finally {
    setTrying(false)
    void read()
  }
}
