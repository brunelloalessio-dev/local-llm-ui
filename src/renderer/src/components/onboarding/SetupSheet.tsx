import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { isInstalled } from '../../../../shared/recommendedModel'
import type { TrialResult, SetupState, Settings } from '../../../../shared/types'
import { useCloseSheet } from '../common/closeSheet'
import { Sheet } from '../common/Sheet'
import { PhoneSetup } from '../phone/PhoneSetup'
import { useLanguage } from '../../language'
import { type Status, StatusIcon } from './StatusIcon'

/** One row of the checklist: state, texts, an optional button and optional content below. */
type CheckRow = {
  id: string
  status: Status
  title: string
  text: string
  action?: { label: string; run: () => void; primary?: boolean }
  extra?: ReactNode
}

/**
 * Formats a size in gigabytes, with the decimal mark of the language.
 *
 * @param bytes size in bytes
 * @param language language code
 * @returns the text
 * @example gigabytes(4_700_000_000, 'it') // '4,7 GB'
 */
const gigabytes = (bytes: number, language: string): string =>
  `${(bytes / 1e9).toLocaleString(language, { maximumFractionDigits: 1 })} GB`

// Button looks: shared shape, highlighted, outlined.
const button = 'shrink-0 rounded-full px-3 py-1.5 text-xs'
const primaryButton = `${button} tono font-medium`
const outlineButton = `${button} border border-white/20 text-white/80 hover:bg-white/10`

/**
 * The checklist: what is there, what is missing, and the button to fix it.
 * Rows: model server, model, a test answer, web search and phone.
 *
 * ! Only in the window: downloading and installing must not be reachable from the network.
 *
 * @param props.settings current settings
 * @param props.onSettings saves a change to the settings
 * @returns the sheet with the list
 */
export function SetupSheet({
  settings,
  onSettings
}: {
  settings: Settings
  onSettings: (patch: Partial<Settings>) => void
}) {
  const onClose = useCloseSheet()
  const { lingua: language, testi: all } = useLanguage()
  const labels = all.setup
  const api = window.lume.preparazione!
  const [data, setData] = useState<SetupState | null>(null)
  const [trial, setTrial] = useState<TrialResult | null>(null)
  const [trying, setTrying] = useState(false)
  const [installing, setInstalling] = useState(false)
  const [checking, setChecking] = useState(false)
  const [phoneOpen, setPhoneOpen] = useState(false)

  /**
   * Reads the state of the setup. A failed read is ignored: the next round tries again.
   *
   * @param recheck true to check everything again instead of using what is already known
   */
  const read = useCallback(
    (recheck = false) =>
      api
        .stato(recheck)
        .then(setData)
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
  useEffect(() => setTrial(null), [data?.modello])

  /** Asks the model for a short answer and keeps the outcome, errors included. */
  async function tryReply() {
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

  /**
   * Chooses an installed model, then reads the state again.
   *
   * @param name model name
   */
  function chooseModel(name: string) {
    void api.usa(name).then(() => read())
  }

  /**
   * Builds the rows of the checklist from the state. Each row waits for the ones it depends on.
   *
   * @param state state read from the computer
   * @returns server, model, test, web search and phone rows, in this order
   */
  function rows(state: SetupState): CheckRow[] {
    const openai = settings.provider === 'openai'
    const online = state.status.online
    const ready = online && state.status.models.includes(state.modello)

    const server: CheckRow = online
      ? {
          id: 'server',
          status: 'ok',
          title: openai ? labels.serverUp : labels.ollamaUp,
          text: openai ? settings.openaiBaseUrl : labels.ollamaWhat
        }
      : openai
        ? {
            id: 'server',
            status: 'manca',
            title: labels.serverDown,
            text: labels.checkAddress
          }
        : {
            id: 'server',
            status: 'manca',
            title: labels.ollamaDown,
            text: labels.getOllamaText,
            action: {
              label: labels.getOllama,
              primary: true,
              run: () => void window.lume.openExternal('https://ollama.com/download')
            }
          }

    const suggested = state.consigliato
    const others = state.status.models.filter((name) => name !== state.modello).slice(0, 6)
    const installed = isInstalled(state.status.models, suggested.nome)
    let modelRow: CheckRow
    if (downloading && download) {
      const percent = download.totale ? Math.round((download.fatto / download.totale) * 100) : 0
      modelRow = {
        id: 'modello',
        status: 'lavoro',
        title: labels.downloading,
        text: download.totale
          ? labels.downloaded(download.nome, gigabytes(download.fatto, language), gigabytes(download.totale, language))
          : labels.beginning(download.nome),
        action: { label: labels.stop, run: () => void api.ferma().then(() => read()) },
        extra: (
          <div
            className="h-1.5 rounded-full bg-white/10"
            role="progressbar"
            aria-valuenow={percent}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <div className="h-1.5 rounded-full bg-[#e7a33a]" style={{ width: `${percent}%` }} />
          </div>
        )
      }
    } else if (ready) {
      modelRow = { id: 'modello', status: 'ok', title: labels.modelReady, text: state.modello }
    } else if (!online) {
      modelRow = {
        id: 'modello',
        status: 'attesa',
        title: labels.model,
        text: openai ? labels.needsServer : labels.needsOllama
      }
    } else {
      const computer = labels.computer(Math.round(state.memoriaGb), state.videoGb ? Math.round(state.videoGb) : 0)
      // The size is written the Italian way: other languages use a dot.
      const size = language === 'it' ? suggested.peso : suggested.peso.replace(',', '.')
      modelRow = {
        id: 'modello',
        status: 'manca',
        title: openai ? labels.chooseModel : labels.modelMissing,
        text: openai
          ? labels.notOnServer(state.modello)
          : installed
            ? labels.suggestInstalled(computer, suggested.nome)
            : labels.suggestDownload(computer, suggested.nome, size),
        action: openai
          ? undefined
          : installed
            ? { label: labels.useThis, primary: true, run: () => chooseModel(suggested.nome) }
            : { label: labels.download, primary: true, run: () => void api.scarica(suggested.nome).then(() => read()) },
        extra: (
          <>
            {download?.errore && <p className="text-xs leading-5 text-red-300">{download.errore}</p>}
            {others.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5 text-xs">
                <span className="text-white/50">{labels.orUseYours}</span>
                {others.map((name) => (
                  <button
                    key={name}
                    type="button"
                    className="rounded-full border border-white/15 px-2 py-0.5 hover:bg-white/10"
                    onClick={() => chooseModel(name)}
                  >
                    {name}
                  </button>
                ))}
              </div>
            )}
          </>
        )
      }
    }

    let replyRow: CheckRow
    if (!ready) replyRow = { id: 'prova', status: 'attesa', title: labels.test, text: labels.needsModel }
    else if (trying)
      replyRow = {
        id: 'prova',
        status: 'lavoro',
        title: labels.waitingReply,
        text: labels.firstTimeSlow
      }
    else if (trial?.ok)
      replyRow = {
        id: 'prova',
        status: 'ok',
        title: labels.testPassed,
        text: labels.testReply(trial.secondi, trial.testo ?? '')
      }
    else if (trial) {
      replyRow = {
        id: 'prova',
        status: 'manca',
        title: labels.testFailed,
        text: trial.errore || '',
        action: { label: labels.again, run: () => void tryReply() }
      }
    } else {
      replyRow = {
        id: 'prova',
        status: 'attesa',
        title: labels.test,
        text: labels.testWhat,
        action: { label: labels.runTest, primary: true, run: () => void tryReply() }
      }
    }

    const search = state.ricerca
    let webRow: CheckRow
    if (search.inCorso || installing)
      webRow = { id: 'web', status: 'lavoro', title: labels.preparingWeb, text: labels.fewMinutes }
    else if (search.stato === 'pronta')
      webRow = {
        id: 'web',
        status: 'ok',
        title: labels.webReady,
        text: labels.webWhat
      }
    else if (search.stato === 'manca-python') {
      webRow = {
        id: 'web',
        status: 'manca',
        title: labels.web,
        text: labels.needsPython,
        action: {
          label: labels.getPython,
          run: () => void window.lume.openExternal('https://www.python.org/downloads/')
        }
      }
    } else {
      webRow = {
        id: 'web',
        status: 'manca',
        title: labels.web,
        text: search.errore || labels.needsLibrary,
        action: {
          label: labels.prepare,
          primary: true,
          run: () => {
            setInstalling(true)
            void api.preparaRicerca().finally(() => {
              setInstalling(false)
              void read()
            })
          }
        }
      }
    }

    const phoneRow: CheckRow = {
      id: 'telefono',
      status: state.dispositivoVisto ? 'ok' : 'attesa',
      title: state.dispositivoVisto ? labels.phoneSeen : labels.phone,
      text: state.dispositivoVisto ? labels.phoneSeenText : labels.phoneText,
      action: { label: phoneOpen ? labels.closeSteps : labels.connect, run: () => setPhoneOpen((open) => !open) },
      extra: phoneOpen ? <PhoneSetup settings={settings} onSettings={onSettings} /> : undefined
    }

    return [server, modelRow, replyRow, webRow, phoneRow]
  }

  const list = data ? rows(data) : []
  const done = list.filter((row) => row.status === 'ok').length
  const left = list.length - done
  const subtitle = !data ? labels.checking : left === 0 ? labels.allSet : labels.progress(done, left)

  return (
    <div lang={language} className="contents">
      <Sheet title={labels.title} subtitle={subtitle}>
        <ul>
          {list.map((row) => (
            <li key={row.id} className="border-b border-white/10 py-3 last:border-0">
              <div className="flex items-start gap-3">
                <StatusIcon status={row.status} />
                <div className="min-w-0 flex-1">
                  <p className="text-sm text-white/90">{row.title}</p>
                  <p className="selezionabile break-words text-xs leading-5 text-white/55">{row.text}</p>
                </div>
                {row.action && (
                  <button
                    type="button"
                    className={row.action.primary ? primaryButton : outlineButton}
                    onClick={row.action.run}
                  >
                    {row.action.label}
                  </button>
                )}
              </div>
              {row.extra && <div className="mt-2 space-y-2 pl-8">{row.extra}</div>}
            </li>
          ))}
        </ul>
        <div className="mt-4 flex justify-between gap-2">
          <button
            type="button"
            disabled={checking}
            className="rounded-full border border-white/20 px-4 py-2 text-sm text-white/80 hover:bg-white/10 disabled:opacity-40"
            onClick={() => {
              setChecking(true)
              void read(true).finally(() => setChecking(false))
            }}
          >
            {checking ? labels.checking : labels.recheck}
          </button>
          <button type="button" onClick={onClose} className="tono rounded-full px-4 py-2 text-sm font-medium">
            {labels.start}
          </button>
        </div>
      </Sheet>
    </div>
  )
}
