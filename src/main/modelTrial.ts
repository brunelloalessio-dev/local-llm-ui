// The tool trial: asks a model fixed questions with the system prompt and the tools the app offers, and
// judges only the first tool it calls; nothing runs. The whole list is `npm run prova-strumenti`; the
// quick one is «Try» beside an installed model in the Settings.
import { TRIAL_ASK_MAX_MS } from '../shared/limits'
import { namedInMessage, offerableProcedures, procedureHint } from '../shared/procedureChoice'
import { toolCallsFromText } from '../shared/toolCallText'
import { TRIAL_CASES, TRIAL_PROCEDURE, type TrialCase } from '../shared/toolTrial/cases'
import { grade, totals, type FirstCall } from '../shared/toolTrial/grade'
import type { ChatStart, Conversation, OllamaMessage, Settings } from '../shared/types'
import type { ToolTrialResult } from '../shared/setupTypes'
import { replyInProgress } from './chat'
import { chatBody } from './ollamaStream'
import { computerTexts } from './language'
import { systemPrompt, timeNow } from './prompts'
import type { PreparedTurn } from './reply/prepare'
import { cardsOffered } from './reply/turnSetup'
import { startLive, type Live } from './reply/live'
import { replyTools } from './reply/toolList'
import { getSettings } from './store'

/** The project whose documents the trial's `project` chat searches (`test/trialProject.ts` fills it). */
export const TRIAL_PROJECT = 'prova-strumenti'

/** The document already sent in the `work` chat, so that the revision and study tools are offered. */
const TRIAL_DOCUMENT = { nome: 'Appunti.txt', testo: 'Appunti di prova, lunghi quanto basta per studiarli.' }

/** Which chat a question is asked in: see `TrialCase.setup`. */
export type TrialSetup = NonNullable<TrialCase['setup']> | 'chat'

/**
 * A reply as the app builds it for a chat typed in the window, with Web on and the Calendar open.
 *
 * @param model - the model to ask
 * @param project - a project whose documents the chat can search, when the trial needs them
 * @param work - a chat with Web off and a document already sent: the cards are filled in by `trialSetup`
 * @returns the reply state the tool list reads
 */
export function trialLive(model: string, project?: string, work = false): Live {
  const request = { mode: 'chat', webSearch: !work, model } as ChatStart
  const messages = work ? [{ role: 'user', content: 'Ecco gli appunti', documento: TRIAL_DOCUMENT }] : []
  const conversation = { id: 'trial', messages, transcript: [], quadernoId: project } as unknown as Conversation
  const prepared = {
    draft: { traces: [] },
    turn: { role: 'user', content: '' },
    documents: []
  } as unknown as PreparedTurn
  const live = startLive(() => undefined, request, new AbortController(), conversation, { ...prepared, tools: true })
  return { ...live, calendar: null, reminders: null, events: true }
}

/**
 * The settings, the reply and the system prompt of one kind of trial chat: what the app would send.
 *
 * @param settings - the server's settings
 * @param model - the model to ask
 * @param setup - the chat the question is asked in
 * @returns what `askTrial` needs
 */
export function trialSetup(settings: Settings, model: string, setup: TrialSetup = 'chat') {
  if (setup !== 'work') {
    const live = trialLive(model, setup === 'project' ? TRIAL_PROJECT : undefined)
    return { settings, live, system: trialSystem(settings) }
  }
  // Scripts and file changes are off by default: the trial switches them on, as a person who uses them would.
  const open = { ...settings, codeRunOn: true, filesWriteOn: true }
  const live = trialLive(model, TRIAL_PROJECT, true)
  live.cards = cardsOffered(live, open, { remoti: [] } as never)
  return { settings: open, live, system: trialSystem(open, false) }
}

/**
 * The user turn as `prepareTurn` writes it: the hint for a named procedure, and the time at the end.
 *
 * @param question - what the person writes
 * @returns the message for the model
 */
function userTurn(question: string): OllamaMessage {
  const named = namedInMessage(offerableProcedures([TRIAL_PROCEDURE]), question)
  return { role: 'user', content: question + (named ? procedureHint(named) : ''), ora: timeNow() }
}

/**
 * Asks one question and returns the first call, read from the text too as the app does.
 *
 * @param settings - the server
 * @param model - the model
 * @param system - the system prompt
 * @param live - the reply, for the tools
 * @param item - the question
 * @returns the first call, the tools offered, how long it took and the start of what the model wrote
 * @throws when Ollama refuses the request, as with a tool call it cannot read
 */
export async function askTrial(settings: Settings, model: string, system: string, live: Live, item: TrialCase) {
  const tools = replyTools(live, settings)
  const body = { ...chatBody(settings, model, system, [userTurn(item.question)], tools), stream: false }
  const started = Date.now()
  const response = await fetch(`${settings.ollamaUrl.replace(/\/+$/, '')}/api/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    // ! Without it an Ollama that hangs would keep «Try» busy until Fioca restarts.
    signal: AbortSignal.timeout(TRIAL_ASK_MAX_MS)
  })
  if (!response.ok) throw new Error(`Ollama: ${response.status} ${await response.text()}`)
  const data = (await response.json()) as {
    message?: { content?: string; tool_calls?: { function: { name: string; arguments: unknown } }[] }
  }
  const names = tools.map((tool) => tool.function.name)
  const calls = data.message?.tool_calls?.length
    ? data.message.tool_calls
    : (toolCallsFromText(data.message?.content ?? '', names) ?? [])
  const first: FirstCall = calls[0] ? { name: calls[0].function.name, arguments: calls[0].function.arguments } : null
  return { first, names, ms: Date.now() - started, said: (data.message?.content ?? '').slice(0, 300) }
}

/** The system prompt of the trial: a chat typed in the window, with Web on unless the chat is a `work` one. */
export const trialSystem = (settings: Settings, web = true): string =>
  systemPrompt('chat', web, '', undefined, undefined, false, true, false, settings.deepSearch)

/** A quick trial is running: a second one waits for it. */
let trying = false

/**
 * The quick trial of a model installed here: the questions marked `quick`, one after the other.
 * ! It loads the model, with the same `num_ctx` as the chats: whoever presses «Try» asked for it.
 *
 * @param model - the model to try
 * @returns how many first choices were right, acceptable and wrong, and the seconds per question
 * @throws a readable error when a reply is being written or another trial is running
 */
export async function quickTrial(model: string): Promise<ToolTrialResult> {
  const words = computerTexts().errors
  if (replyInProgress() || trying) throw new Error(words.trialBusy)
  trying = true
  try {
    const settings = getSettings()
    if (settings.provider === 'openai') throw new Error(words.trialOllamaOnly)
    const live = trialLive(model)
    const system = trialSystem(settings)
    const verdicts = []
    let ms = 0
    for (const item of TRIAL_CASES.filter((trial) => trial.quick)) {
      const asked = await askTrial(settings, model, system, live, item).catch(() => null)
      // A request Ollama refused is a miss, even where no tool was expected: the answer never came.
      const graded = grade(item, asked?.first ?? null, asked?.names ?? [])
      verdicts.push(asked ? graded : { ...graded, outcome: 'wrong' as const })
      ms += asked?.ms ?? 0
    }
    const count = totals(verdicts)
    return {
      right: count.right,
      acceptable: count.acceptable,
      wrong: count.wrong,
      total: verdicts.length,
      seconds: Math.round(ms / verdicts.length / 100) / 10
    }
  } finally {
    trying = false
  }
}
