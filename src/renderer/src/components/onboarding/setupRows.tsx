import type { ReactNode } from 'react'
import { TESTI } from '../../../../shared/lingue/index'
import { isInstalled } from '../../../../shared/recommendedModel'
import type { RemoteInfo, Settings, SetupState, TrialResult } from '../../../../shared/types'
import { whyNot, type WhyId, type WhyInput } from '../../../../shared/whyNot'
import { PhoneSetup } from '../phone/PhoneSetup'
import type { Status } from './StatusIcon'

/** The texts of the checklist, taken from the Italian copy. */
type Labels = (typeof TESTI)['it']['setup']

/** One row of the checklist: state, texts, an optional button and optional content below. */
export type CheckRow = {
  id: string
  status: Status
  title: string
  text: string
  action?: { label: string; run: () => void; primary?: boolean }
  extra?: ReactNode
}

/** What the rows read besides the state reported by the computer. */
type Input = {
  state: SetupState
  /** How the home network is doing, or null until the window has asked. */
  network: RemoteInfo | null
  settings: Settings
  onSettings: (patch: Partial<Settings>) => void
  labels: Labels
  language: string
  downloading: boolean
  download: SetupState['scaricamento'] | undefined
  chooseModel: (name: string) => void
  trying: boolean
  trial: TrialResult | null
  tryReply: () => void
  installing: boolean
  prepareSearch: () => void
  phoneOpen: boolean
  togglePhone: () => void
  read: () => void
}

/**
 * Formats a size in gigabytes, with the decimal mark of the language.
 *
 * @param bytes - size in bytes
 * @param language - language code
 * @returns the text
 * @example gigabytes(4_700_000_000, 'it') // '4,7 GB'
 */
const gigabytes = (bytes: number, language: string): string =>
  `${(bytes / 1e9).toLocaleString(language, { maximumFractionDigits: 1 })} GB`

/**
 * Builds the rows of the checklist. Each row waits for the ones it depends on.
 *
 * @param input - the state and the actions
 * @returns the problems, when there are any, then server, model, test, web search and phone
 */
export function checklistRows(input: Input): CheckRow[] {
  const why = whyRow(input)
  return [...(why ? [why] : []), serverRow(input), modelRow(input), replyRow(input), webRow(input), phoneRow(input)]
}

/**
 * The model server: up, or how to install Ollama, or a note to check the address.
 *
 * @param input - the state and the texts
 * @returns the row
 */
function serverRow(input: Input): CheckRow {
  const { state, settings, labels } = input
  const openai = settings.provider === 'openai'
  if (state.status.online) {
    return {
      id: 'server',
      status: 'ok',
      title: openai ? labels.serverUp : labels.ollamaUp,
      text: openai ? settings.openaiBaseUrl : labels.ollamaWhat
    }
  }
  if (openai) return { id: 'server', status: 'manca', title: labels.serverDown, text: labels.checkAddress }
  // One line that says the one thing to do: open Ollama if it is here, otherwise get it.
  if (state.ollamaInstalled) {
    return {
      id: 'server',
      status: 'manca',
      title: labels.ollamaClosed,
      text: labels.openOllamaText,
      action: { label: labels.openOllama, primary: true, run: () => void window.lume.preparazione?.apriOllama() }
    }
  }
  return {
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
}

/**
 * The model: downloading, ready, waiting for the server, or the suggested one.
 *
 * @param input - the state and the actions
 * @returns the row
 */
function modelRow(input: Input): CheckRow {
  const { state, settings, labels, downloading, download } = input
  const ready = state.status.online && state.status.models.includes(state.modello)
  if (downloading && download) return downloadingRow(input, download)
  if (ready) return { id: 'modello', status: 'ok', title: labels.modelReady, text: state.modello }
  if (!state.status.online) {
    return {
      id: 'modello',
      status: 'attesa',
      title: labels.model,
      text: settings.provider === 'openai' ? labels.needsServer : labels.needsOllama
    }
  }
  return missingModelRow(input)
}

/**
 * The bar shown while a model is being downloaded, with the button that stops it.
 *
 * @param input - the texts and the language
 * @param download - how far the download has got
 * @returns the row
 */
function downloadingRow(input: Input, download: NonNullable<SetupState['scaricamento']>): CheckRow {
  const { labels, language, read } = input
  const percent = download.totale ? Math.round((download.fatto / download.totale) * 100) : 0
  return {
    id: 'modello',
    status: 'lavoro',
    title: labels.downloading,
    text: download.totale
      ? labels.downloaded(download.nome, gigabytes(download.fatto, language), gigabytes(download.totale, language))
      : labels.beginning(download.nome),
    action: { label: labels.stop, run: () => void window.lume.preparazione!.ferma().then(() => read()) },
    extra: (
      <div
        className="h-1.5 rounded-full bg-white/10"
        role="progressbar"
        aria-valuenow={percent}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div className="h-1.5 rounded-full bg-accent" style={{ width: `${percent}%` }} />
      </div>
    )
  }
}

/**
 * The suggested model, when the server is up and that model is not the one in use.
 *
 * @param input - the state and the actions
 * @returns the row
 */
function missingModelRow(input: Input): CheckRow {
  const { state, settings, labels, language, chooseModel, download, read } = input
  const openai = settings.provider === 'openai'
  const suggested = state.consigliato
  const others = state.status.models.filter((name) => name !== state.modello).slice(0, 6)
  const installed = isInstalled(state.status.models, suggested.nome)
  const computer = labels.computer(Math.round(state.memoriaGb), state.videoGb ? Math.round(state.videoGb) : 0)
  // The size is written the Italian way: other languages use a dot.
  const size = language === 'it' ? suggested.peso : suggested.peso.replace(',', '.')
  return {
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
        : {
            label: labels.download,
            primary: true,
            run: () => void window.lume.preparazione!.scarica(suggested.nome).then(() => read())
          },
    extra: modelChoices(labels, download?.errore, others, chooseModel)
  }
}

/**
 * The error of a failed download, and the other installed models.
 *
 * @param labels - texts of the checklist
 * @param errore - error of the last download, if any
 * @param others - other installed models
 * @param chooseModel - uses one of them
 * @returns the note under the row
 */
function modelChoices(
  labels: Labels,
  errore: string | undefined,
  others: string[],
  chooseModel: (name: string) => void
) {
  return (
    <>
      {errore && <p className="text-xs leading-5 text-red-300">{errore}</p>}
      {others.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          <span className="text-white/70">{labels.orUseYours}</span>
          {others.map((name) => (
            <button
              key={name}
              type="button"
              className="rounded-full border border-white/20 px-2 py-0.5 hover:bg-white/10"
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

/**
 * The short test answer.
 *
 * @param input - whether the model is ready and how the last test went
 * @returns the row
 */
function replyRow(input: Input): CheckRow {
  const { state, labels, trying, trial, tryReply } = input
  const ready = state.status.online && state.status.models.includes(state.modello)
  if (!ready) return { id: 'prova', status: 'attesa', title: labels.test, text: labels.needsModel }
  if (trying) return { id: 'prova', status: 'lavoro', title: labels.waitingReply, text: labels.firstTimeSlow }
  if (trial?.ok)
    return {
      id: 'prova',
      status: 'ok',
      title: labels.testPassed,
      text: labels.testReply(trial.secondi, trial.testo ?? '')
    }
  if (trial)
    return {
      id: 'prova',
      status: 'manca',
      title: labels.testFailed,
      text: trial.errore || '',
      action: { label: labels.again, run: tryReply }
    }
  return {
    id: 'prova',
    status: 'attesa',
    title: labels.test,
    text: labels.testWhat,
    action: { label: labels.runTest, primary: true, run: tryReply }
  }
}

/**
 * Web search: ready, waiting for Python, or the library still to install.
 *
 * @param input - the search state and the install action
 * @returns the row
 */
function webRow(input: Input): CheckRow {
  const { state, labels, installing, prepareSearch } = input
  const search = state.ricerca
  if (search.inCorso || installing)
    return { id: 'web', status: 'lavoro', title: labels.preparingWeb, text: labels.fewMinutes }
  if (search.stato === 'pronta') return { id: 'web', status: 'ok', title: labels.webReady, text: labels.webWhat }
  if (search.stato === 'manca-python') {
    return {
      id: 'web',
      status: 'manca',
      title: labels.web,
      text: labels.needsPython,
      action: { label: labels.getPython, run: () => void window.lume.openExternal('https://www.python.org/downloads/') }
    }
  }
  return {
    id: 'web',
    status: 'manca',
    title: labels.web,
    text: search.errore || labels.needsLibrary,
    action: { label: labels.prepare, primary: true, run: prepareSearch }
  }
}

/**
 * The phone: seen, or the steps to connect it.
 *
 * @param input - whether a phone has connected, and the settings it needs
 * @returns the row
 */
function phoneRow(input: Input): CheckRow {
  const { state, settings, onSettings, labels, phoneOpen, togglePhone } = input
  return {
    id: 'telefono',
    status: state.dispositivoVisto ? 'ok' : 'attesa',
    title: state.dispositivoVisto ? labels.phoneSeen : labels.phone,
    text: state.dispositivoVisto ? labels.phoneSeenText : labels.phoneText,
    action: { label: phoneOpen ? labels.closeSteps : labels.connect, run: togglePhone },
    extra: phoneOpen ? <PhoneSetup settings={settings} onSettings={onSettings} /> : undefined
  }
}

/**
 * The facts the diagnosis reads. Until the window has asked, the network is left out.
 *
 * @param input - the checklist
 * @returns the facts
 */
function whyFacts(input: Input): WhyInput {
  const { state, settings, network } = input
  return {
    serverOnline: state.status.online,
    openai: settings.provider === 'openai',
    portError: network?.errore ?? '',
    networkKnown: network?.role === 'host',
    homeOpen: !settings.soloMac,
    homeAddress: network?.indirizzo ?? null,
    pythonMissing: state.ricerca.stato === 'manca-python',
    calendarOn: settings.calendarOn,
    remindersOn: settings.remindersOn,
    calendarUrl: settings.calendarUrl,
    mac: state.mac,
    access: state.access
  }
}

/**
 * What to do about one problem.
 *
 * @param id - which problem
 * @param input - the checklist, for the port's own sentence and which server it is
 * @returns the sentence
 */
function whySentence(id: WhyId, input: Input): string {
  const labels = input.labels
  if (id === 'port') return input.network?.errore || ''
  if (id === 'network') return input.settings.soloMac ? labels.whyNetworkClosed : labels.whyNetworkMissing
  if (id === 'python') return labels.whyPython
  if (id === 'calendar') return labels.whyCalendar
  if (id === 'reminders') return labels.whyReminders
  return labels.whyCalendarAddress
}

/**
 * The row that lists only what is in the way. Nothing, when everything it watches is fine,
 * so the sheet stays as it was.
 *
 * @param input - the checklist
 * @returns the row, or null
 */
function whyRow(input: Input): CheckRow | null {
  // The server has its own row above, with the button: it is not said twice.
  const problems = whyNot(whyFacts(input)).filter((id) => id !== 'server')
  if (problems.length === 0) return null
  const { labels } = input
  return {
    id: 'why',
    status: 'manca',
    title: labels.whyTitle,
    text: labels.whySome(problems.length),
    extra: (
      <ul className="space-y-2">
        {problems.map((id) => (
          <li key={id} className="text-xs leading-5 text-white/70">
            {whySentence(id, input)}
            {id === 'calendar' && (
              <button
                type="button"
                className="text-white ml-2 underline"
                onClick={() => void window.lume.calendarPermission?.openSettings()}
              >
                {labels.whyOpen}
              </button>
            )}
          </li>
        ))}
      </ul>
    )
  }
}
