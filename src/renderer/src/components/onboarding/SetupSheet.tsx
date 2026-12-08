import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { isInstalled } from '../../../../shared/recommendedModel'
import type { TrialResult, SetupState, Settings } from '../../../../shared/types'
import { Sheet } from '../common/Sheet'
import { PhoneSetup } from '../phone/PhoneSetup'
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
 * Formats a size in gigabytes, Italian style.
 *
 * @param bytes size in bytes
 * @returns the text
 * @example gigabytes(4_700_000_000) // '4,7 GB'
 */
const gigabytes = (bytes: number): string => `${(bytes / 1e9).toLocaleString('it', { maximumFractionDigits: 1 })} GB`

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
 * @param props.onClose closes the sheet
 * @returns the sheet with the list
 */
export function SetupSheet({
  settings,
  onSettings,
  onClose
}: {
  settings: Settings
  onSettings: (patch: Partial<Settings>) => void
  onClose: () => void
}) {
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
          title: openai ? 'Il server del modello risponde' : 'Ollama è acceso',
          text: openai ? settings.openaiBaseUrl : 'È il programma che fa girare il modello.'
        }
      : openai
        ? {
            id: 'server',
            status: 'manca',
            title: 'Il server del modello non risponde',
            text: 'Controlla indirizzo e chiave nelle Impostazioni.'
          }
        : {
            id: 'server',
            status: 'manca',
            title: 'Ollama non risponde',
            text: 'È il programma gratuito che fa girare il modello. Scaricalo, installalo, aprilo: questa riga si aggiorna da sola.',
            action: {
              label: 'Scarica Ollama',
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
        title: 'Scarico il modello',
        text: download.totale
          ? `${download.nome}: ${gigabytes(download.fatto)} di ${gigabytes(download.totale)}`
          : `${download.nome}: comincio…`,
        action: { label: 'Ferma', run: () => void api.ferma().then(() => read()) },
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
      modelRow = { id: 'modello', status: 'ok', title: 'Modello pronto', text: state.modello }
    } else if (!online) {
      modelRow = {
        id: 'modello',
        status: 'attesa',
        title: 'Modello',
        text: openai ? 'Prima serve il server.' : 'Prima serve Ollama.'
      }
    } else {
      const computer = `Questo computer ha ${Math.round(state.memoriaGb)} GB di memoria${state.videoGb ? ` e una scheda video da ${Math.round(state.videoGb)} GB` : ''}`
      modelRow = {
        id: 'modello',
        status: 'manca',
        title: openai ? 'Modello da scegliere' : 'Manca il modello',
        text: openai
          ? `Il server non ha «${state.modello}». Scegline uno qui sotto, o scrivilo nelle Impostazioni.`
          : `${computer}: ti consiglio ${suggested.nome}${installed ? ', che hai già.' : `, ${suggested.peso} da scaricare.`}`,
        action: openai
          ? undefined
          : installed
            ? { label: 'Usa questo', primary: true, run: () => chooseModel(suggested.nome) }
            : { label: 'Scarica', primary: true, run: () => void api.scarica(suggested.nome).then(() => read()) },
        extra: (
          <>
            {download?.errore && <p className="text-xs leading-5 text-red-300">{download.errore}</p>}
            {others.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5 text-xs">
                <span className="text-white/50">Oppure usa quello che hai:</span>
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
    if (!ready)
      replyRow = { id: 'prova', status: 'attesa', title: 'Prova di risposta', text: 'Prima serve il modello.' }
    else if (trying)
      replyRow = {
        id: 'prova',
        status: 'lavoro',
        title: 'Aspetto la risposta…',
        text: 'La prima volta può metterci un minuto.'
      }
    else if (trial?.ok)
      replyRow = {
        id: 'prova',
        status: 'ok',
        title: 'Prova riuscita',
        text: `${trial.secondi} ${trial.secondi === 1 ? 'secondo' : 'secondi'}. «${trial.testo}»`
      }
    else if (trial) {
      replyRow = {
        id: 'prova',
        status: 'manca',
        title: 'La prova non è riuscita',
        text: trial.errore || '',
        action: { label: 'Riprova', run: () => void tryReply() }
      }
    } else {
      replyRow = {
        id: 'prova',
        status: 'attesa',
        title: 'Prova di risposta',
        text: 'Controlla che il modello risponda davvero.',
        action: { label: 'Prova', primary: true, run: () => void tryReply() }
      }
    }

    const search = state.ricerca
    let webRow: CheckRow
    if (search.inCorso || installing)
      webRow = { id: 'web', status: 'lavoro', title: 'Preparo la ricerca web…', text: 'Può volerci un paio di minuti.' }
    else if (search.stato === 'pronta')
      webRow = {
        id: 'web',
        status: 'ok',
        title: 'Ricerca web pronta',
        text: 'Il modello può cercare notizie e fatti di oggi.'
      }
    else if (search.stato === 'manca-python') {
      webRow = {
        id: 'web',
        status: 'manca',
        title: 'Ricerca web',
        text: 'Facoltativa. Serve Python 3.10 o più recente: installalo, poi premi Ricontrolla.',
        action: {
          label: 'Scarica Python',
          run: () => void window.lume.openExternal('https://www.python.org/downloads/')
        }
      }
    } else {
      webRow = {
        id: 'web',
        status: 'manca',
        title: 'Ricerca web',
        text: search.errore || 'Python c’è, manca la libreria per cercare. La scarico in una cartella a parte.',
        action: {
          label: 'Prepara',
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
      title: state.dispositivoVisto ? 'Un dispositivo si è collegato' : 'Telefono',
      text: state.dispositivoVisto
        ? 'Fioca si usa anche da lì.'
        : 'Facoltativo: usa Fioca dal telefono, sulla stessa Wi-Fi.',
      action: { label: phoneOpen ? 'Chiudi i passi' : 'Collega', run: () => setPhoneOpen((open) => !open) },
      extra: phoneOpen ? <PhoneSetup settings={settings} onSettings={onSettings} /> : undefined
    }

    return [server, modelRow, replyRow, webRow, phoneRow]
  }

  const list = data ? rows(data) : []
  const done = list.filter((row) => row.status === 'ok').length
  const left = list.length - done
  const subtitle = !data
    ? 'Controllo…'
    : left === 0
      ? 'È tutto a posto.'
      : `${done} ${done === 1 ? 'cosa' : 'cose'} a posto, ${left} da vedere`

  return (
    <Sheet title="Prepariamo Fioca" subtitle={subtitle} onClose={onClose}>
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
          {checking ? 'Controllo…' : 'Ricontrolla'}
        </button>
        <button type="button" onClick={onClose} className="tono rounded-full px-4 py-2 text-sm font-medium">
          Comincia a scrivere
        </button>
      </div>
    </Sheet>
  )
}
