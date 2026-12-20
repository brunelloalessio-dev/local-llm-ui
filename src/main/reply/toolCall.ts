import { pageChars } from '../../shared/documentParts'
import { PROPOSAL_TOOL, proposalFromArgs } from '../../shared/automationProposal'
import { siteOf } from '../../shared/workSummary'
import type { Conversation, OllamaToolCall, Settings, ToolTrace, UiMessage } from '../../shared/types'
import { ToolError, runTool, type ToolPayload } from '../tools'
import { computerTexts } from '../language'
import { recordError } from '../errorLog'
import { CALENDAR_TOOL, type CalendarBlock } from '../../shared/calendar'
import { REMINDERS_TOOL } from '../../shared/reminders'
import { EVENT_TOOL, REMINDER_TOOL, eventFromArgs, reminderFromArgs } from '../../shared/calendarEvent'

/** What the model reads when it asks for an event or reminder card while proposing them is switched off. */
const CARDS_OFF =
  'Strumento spento: nessuna scheda è comparsa e niente è nel Calendario o in Promemoria. ' +
  'Dillo all’utente e di’ dove si accende: dal computer che fa da server, in Impostazioni › Generali, ' +
  '«Proponi eventi e promemoria» (sul Mac serve prima «Calendario» acceso).'
import { eventsOf, joinCard, setEvents } from '../../shared/eventList'
import { EVENTS_PER_CARD_MAX } from '../../shared/limits'
import { overlapsFor } from '../eventOverlap'
import { listCalendars } from '../calendar'
import { MEMORY_TOOL, memoryFromArgs } from '../../shared/memoryChange'
import { notebookNote } from '../../shared/notebooks'
import { traceFrom, runCalculation } from './traces'
import { runCalendarCall } from './calendarCall'
import { runRemindersCall } from './remindersCall'
import { isExactTool, runExactTool } from './exactTools'
import { isOnlineTool, onlineActivity, runOnlineTool } from './onlineCall'
import type { Emit } from './running'

/** What a tool call needs from the reply that asked for it. */
export type ToolCallContext = {
  emit: Emit
  conversation: Conversation
  /** The answer being written: its traces and proposal are filled in here. */
  draft: UiMessage
  settings: Settings
  signal: AbortSignal
  /** Web search is on for this reply. */
  web: boolean
  /** The model may propose an automation in this chat. */
  canPropose: boolean
  /** Why the Calendar is closed for this reply, or null when the model may read it. */
  calendar: CalendarBlock | null
  /** Why Reminders are closed for this reply, or null when the model may read them. */
  reminders: CalendarBlock | null
  /** The model may propose an event for the Calendar in this reply. */
  events: boolean
}

/**
 * Runs one tool the model asked for (calculator, automation proposal, search or page reading),
 * shows the step on screen and puts its result in the model's context.
 *
 * @param call The call, as the model wrote it.
 * @param context The reply it belongs to.
 * @returns `aborted` when Stop arrived meanwhile (nothing was recorded), `pythonBroken` when the
 * search tools cannot run because Python is missing.
 */
export async function runToolCall(
  call: OllamaToolCall,
  context: ToolCallContext
): Promise<{ aborted: boolean; pythonBroken: boolean }> {
  const { emit, conversation, draft, settings, signal, web, canPropose, calendar, reminders, events } = context
  const args = call.function.arguments || {}
  /** Records a step on screen and its result in the model's context. */
  const addTrace = (trace: ToolTrace, answer: string) => {
    const index = draft.traces?.length ?? 0
    draft.traces = [...(draft.traces || []), trace]
    emit({ type: 'trace', conversationId: conversation.id, messageId: draft.id, trace, indice: index })
    conversation.transcript.push({ role: 'tool', tool_name: trace.name, content: answer })
  }
  if (call.function.name === 'calcola') {
    emit({ type: 'activity', conversationId: conversation.id, text: computerTexts().activity.maths })
    const { trace, risposta: answer } = runCalculation(args)
    addTrace(trace, answer)
    return { aborted: false, pythonBroken: false }
  }
  if (isExactTool(call.function.name)) {
    emit({ type: 'activity', conversationId: conversation.id, text: computerTexts().activity.maths })
    const { trace, risposta: answer } = runExactTool(call.function.name, args)
    addTrace(trace, answer)
    return { aborted: false, pythonBroken: false }
  }
  // Only with Web on, like the search they stand beside: they go online.
  if (isOnlineTool(call.function.name)) {
    if (!web) {
      conversation.transcript.push({
        role: 'tool',
        tool_name: call.function.name,
        content: computerTexts().errors.searchOff
      })
      return { aborted: false, pythonBroken: false }
    }
    emit({ type: 'activity', conversationId: conversation.id, text: onlineActivity(call.function.name, args) })
    const read = await runOnlineTool(call.function.name, args, signal)
    if (!read) return { aborted: true, pythonBroken: false }
    addTrace(read.trace, read.risposta)
    return { aborted: false, pythonBroken: false }
  }
  if (call.function.name === CALENDAR_TOOL) {
    emit({ type: 'activity', conversationId: conversation.id, text: computerTexts().calendar.reading })
    const read = await runCalendarCall(args, calendar, signal, settings.calendarUrl)
    if (!read) return { aborted: true, pythonBroken: false }
    addTrace(read.trace, read.answer)
    return { aborted: false, pythonBroken: false }
  }
  if (call.function.name === REMINDERS_TOOL) {
    emit({ type: 'activity', conversationId: conversation.id, text: computerTexts().reminders.reading })
    const read = await runRemindersCall(args, reminders, signal)
    if (!read) return { aborted: true, pythonBroken: false }
    addTrace(read.trace, read.answer)
    return { aborted: false, pythonBroken: false }
  }
  if (call.function.name === MEMORY_TOOL && canPropose) {
    // Only a card under the answer: the note changes when the person says yes (`decideMemory`).
    const parsed = memoryFromArgs(args, notebookNote(settings, conversation.quadernoId))
    // One card per answer: the facts the model proposes after the reply share it.
    const second = draft.memoria !== undefined
    if ('memory' in parsed && !second) {
      const { add, change, remove } = parsed.memory
      draft.memoria = { righe: add, change, remove, stato: 'proposta' }
    }
    const answer = second
      ? 'C’è già una scheda per la memoria in questa risposta: ne propone una alla volta. Dillo all’utente.'
      : 'memory' in parsed
        ? 'Scheda mostrata all’utente: aspetta la sua conferma. La nota non è ancora cambiata.'
        : `Non riuscito: ${parsed.errore}`
    conversation.transcript.push({ role: 'tool', tool_name: MEMORY_TOOL, content: answer })
    return { aborted: false, pythonBroken: false }
  }
  if (call.function.name === PROPOSAL_TOOL && canPropose) {
    // Only a card under the answer: the user decides, nothing is created here.
    const parsed = proposalFromArgs(args)
    if ('proposta' in parsed) draft.automazione = { proposta: parsed.proposta, stato: 'proposta' }
    const answer =
      'proposta' in parsed
        ? 'Proposta mostrata all’utente: aspetta la sua conferma. Non è ancora attiva.'
        : `Non riuscito: ${parsed.errore}`
    conversation.transcript.push({ role: 'tool', tool_name: PROPOSAL_TOOL, content: answer })
    return { aborted: false, pythonBroken: false }
  }
  if ((call.function.name === EVENT_TOOL || call.function.name === REMINDER_TOOL) && events) {
    // Only a card under the answer: the user decides, nothing is written here.
    const reminder = call.function.name === REMINDER_TOOL
    const parsed = reminder ? reminderFromArgs(args) : eventFromArgs(args)
    // One card per answer: a second event joins its list, so the user still confirms once.
    const join = joinCard(draft, reminder)
    const fits = join === 'new' || join === 'joins'
    const opensFile = process.platform !== 'darwin' && !reminder
    if ('proposal' in parsed && fits) {
      // The same rules as reading: Web on does not matter, since what is read stays on the card.
      const canRead = !reminder && (calendar === null || calendar === 'web')
      const overlaps = canRead ? await overlapsFor(parsed.proposal, settings, signal) : []
      // Only names: where it can go. The menu shows only when there is a choice to make.
      const calendars = opensFile ? [] : await listCalendars(reminder ? 'reminder' : 'event', signal)
      const card = {
        proposal: opensFile ? { ...parsed.proposal, opensFile: true } : parsed.proposal,
        state: 'proposed' as const,
        ...(overlaps.length ? { overlaps } : {}),
        ...(calendars.length > 1 ? { calendars } : {})
      }
      setEvents(draft, [...eventsOf(draft), card])
    }
    const waiting = reminder
      ? 'Il promemoria non è ancora in Promemoria.'
      : opensFile
        ? 'Il file non è ancora stato aperto.'
        : 'L’evento non è ancora nel Calendario.'
    const count = eventsOf(draft).length
    const answer =
      join === 'other-kind'
        ? 'Nella scheda di questa risposta c’è già un altro tipo (eventi e promemoria vanno in risposte diverse). Dillo all’utente.'
        : join === 'full'
          ? `La scheda di questa risposta ne ha già ${EVENTS_PER_CARD_MAX}: gli altri in un’altra risposta. Dillo all’utente.`
          : !('proposal' in parsed)
            ? `Non riuscito: ${parsed.errore}`
            : count > 1
              ? `Aggiunto alla stessa scheda, che ora ne propone ${count}: aspetta la conferma dell’utente. ${waiting}`
              : `Scheda mostrata all’utente: aspetta la sua conferma. ${waiting}`
    conversation.transcript.push({ role: 'tool', tool_name: call.function.name, content: answer })
    return { aborted: false, pythonBroken: false }
  }
  if (call.function.name !== 'fetch_page' && call.function.name !== 'web_search') {
    // * A tool that was never offered is no search: the model hears so under the name it used, and nothing
    // * is drawn above the answer or counted among the search errors.
    emit({ type: 'activity', conversationId: conversation.id, text: computerTexts().activity.unknownTool })
    // ! Seen with gemma4: told only «unknown tool», it said the event cards would appear. Off is said plainly.
    const off = call.function.name === EVENT_TOOL || call.function.name === REMINDER_TOOL
    const refusal = { error: off ? CARDS_OFF : computerTexts().errors.unknownTool(call.function.name) }
    conversation.transcript.push({ role: 'tool', tool_name: call.function.name, content: JSON.stringify(refusal) })
    return { aborted: false, pythonBroken: false }
  }
  const name = call.function.name
  emit({
    type: 'activity',
    conversationId: conversation.id,
    text:
      name === 'web_search'
        ? computerTexts().activity.searching(String(args.query || ''))
        : computerTexts().activity.reading(siteOf(String(args.url || computerTexts().activity.thePage)))
  })
  let payload: ToolPayload
  let pythonBroken = false
  try {
    // The model can ask for a search even when we did not offer it.
    if (!web) throw new ToolError(computerTexts().errors.searchOff, false)
    const pageLimit = pageChars(settings.numCtx, settings.provider === 'openai')
    // A weak model rarely says what it reads the page for: the person's question stands in for it.
    const asked = [...conversation.messages].reverse().find((message) => message.role === 'user')?.content ?? ''
    const withFocus = name === 'fetch_page' && !args.cerca && asked ? { ...args, cerca: asked } : args
    payload = await runTool(
      settings.pythonPath,
      name,
      withFocus,
      settings.maxResults,
      signal,
      pageLimit,
      settings.searxngUrl
    )
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    payload = { error: message }
    if (name === 'web_search' || name === 'fetch_page') recordError('ricerca', message)
    if (error instanceof ToolError && error.missingPython) pythonBroken = true
  }
  if (signal.aborted) return { aborted: true, pythonBroken }
  addTrace(traceFrom(name, args, payload), JSON.stringify(payload))
  return { aborted: false, pythonBroken }
}
