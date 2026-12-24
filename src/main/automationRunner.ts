import { missedRuns } from '../shared/automationMissed'
import { createHash } from 'node:crypto'
import { powerMonitor, powerSaveBlocker } from 'electron'
import { recordError } from './errorLog'
import { changeNote, runHistory } from '../shared/automationChange'
import { RUN_PREVIEW_MAX } from '../shared/automationLog'
import { notesNote } from '../shared/automationNotes'
import {
  DIGEST_ID,
  DIARY_ID,
  opensSheet,
  newAttempt,
  heldUntil,
  dueTime,
  nextDueRun,
  chatTitle,
  shouldAnnounce,
  shownRequest,
  type Automation,
  type DueRun
} from '../shared/automations'
import { localDay } from '../shared/dayKey'
import { hasAttemptsLeft } from '../shared/digest'
import { automationModel, baseNotebook } from '../shared/notebooks'
import type { Attachment, Conversation } from '../shared/types'
import { DOCUMENT_MAX } from '../shared/documentParts'
import { AUTOMATION_RUN_MAX_MS } from '../shared/limits'
import { externalDestination } from './computerFiles'
import { newFilesReport } from './folderRead'
import { basename } from 'path'
import { replyInProgress, startChat, stopChat } from './chat'
import { publish } from './eventStream'
import { ollamaStatus } from './ollama'
import { warmForNextAutomation } from './automationWarmup'
import {
  createConversation,
  deleteConversation,
  recordSignature,
  getAutomations,
  getConversation,
  getSettings,
  getState,
  sortedConversations,
  saveConversation,
  recordOutcome,
  recordUnseen,
  recordWaiting,
  recordRun,
  recordFolderSeen,
  recordEventDone,
  noteExpiringChats
} from './store'
import { computerTexts } from './language'
import { shouldWaitForCharger } from '../shared/battery'
import { readBattery } from './battery'
import { upcomingEventRun } from './eventAutomation'
import { eventKey } from '../shared/eventAutomation'
import { wroteOn } from './diary'
import { prepareMorning } from './morning'
import { commentOnTable, isMonthClose, saveMonthClose, tableFor } from './monthCloseRun'

/** The automation just prepared, for whoever has to notify. `chatId` is empty for the morning sheet, which is not a chat. */
export type Finished = { automazione: Automation; chatId: string }

/** True while one is running, so that two checks do not overlap. */
let working = false

/**
 * Creates the chat an automation writes into. It does not take the place of the one being
 * looked at.
 *
 * @param automation - what is about to run
 * @param now - the current moment, for the title
 * @returns the new chat, not yet saved with these fields
 */
function prepareChat(automation: Automation, now: Date): Conversation {
  const { quaderni: notebooks } = getSettings()
  const project = notebooks.find((notebook) => notebook.id === automation.quadernoId) ?? baseNotebook(notebooks)
  const chat = createConversation({ attiva: false, quadernoId: project.id })
  chat.title = chatTitle(automation, now, computerTexts().automations)
  // ! The model goes in the chat, so the reply, the comment on a table and the «stays here» line all use it.
  if (automation.model) chat.model = automation.model
  chat.mode = automation.mode
  // The files must not leave in a search: with a folder the web stays off.
  chat.webSearch = automation.webSearch && !automation.folder && !automation.beforeEvent
  chat.automatic = true
  chat.automationId = automation.id
  return chat
}

/**
 * Sends the automation's request as an ordinary message.
 *
 * @param automation - its request, mode and web setting
 * @param chat - where to write
 * @param folderText - the new files of the watched folder, sent along as a document
 * @param event - the Calendar event it starts for, told after the request
 * @returns resolves when the reply is over
 */
function writeAnswer(
  automation: Automation,
  chat: Conversation,
  folderText?: string,
  event?: DueRun['event']
): Promise<void> {
  return startChat(
    publish,
    {
      conversationId: chat.id,
      userId: crypto.randomUUID(),
      assistantId: crypto.randomUUID(),
      // ! The title comes from an invitation: it goes in the message, never in the system prompt.
      text: [
        shownRequest(automation, computerTexts().automations),
        event && computerTexts().automations.eventMessage(event.title, event.start, event.location)
      ]
        .filter(Boolean)
        .join('\n\n'),
      ...(folderText && automation.folder ? { documento: folderDocument(automation.folder, folderText) } : {}),
      mode: automation.mode,
      ...(automation.procedureId ? { procedureId: automation.procedureId } : {}),
      model: chat.model,
      webSearch: automation.webSearch && !automation.folder && !automation.beforeEvent
    },
    {
      automatico: true,
      confronto: [
        notesNote(automation.notes ?? ''),
        changeNote(runHistory(sortedConversations(), automation.id, chat.id))
      ]
        .filter(Boolean)
        .join('\n\n')
    }
  )
}

/**
 * Writes the answer, but stops it when it takes longer than `AUTOMATION_RUN_MAX_MS`.
 * ! Stopping is the same as the Stop button; what was written stays, and the error log says why it is short.
 *
 * @param automation - its request, mode and web setting
 * @param chat - where to write
 * @param folderText - the new files of the watched folder
 * @param event - the Calendar event it starts for
 * @returns resolves when the reply is over
 */
async function writeWithinTime(
  automation: Automation,
  chat: Conversation,
  folderText?: string,
  event?: DueRun['event']
): Promise<void> {
  const timer = setTimeout(() => {
    // Only this automation's own reply: not a summary or another answer started meanwhile.
    if (replyInProgress()?.conversationId !== chat.id) return
    recordError('automazione', computerTexts().errors.automationTooLong)
    stopChat()
  }, AUTOMATION_RUN_MAX_MS)
  try {
    await writeAnswer(automation, chat, folderText, event)
  } finally {
    clearTimeout(timer)
  }
}

/**
 * The new files of the folder an automation watches, as one document.
 * ! The only reader of a watched folder. It reads nothing when the model is not kept on this
 * ! computer, and nothing outside the folder chosen from the window.
 *
 * @param automation - what is about to run
 * @param since - files changed after this moment count as new
 * @returns the text and how far it was read, or null when the automation watches nothing or nothing is new
 * @throws when the folder would be read for a model that does not stay here
 */
async function newFolderText(
  automation: Automation,
  since: number
): Promise<{ text: string; readUntil: number | null } | null> {
  if (!automation.folder) return null
  // ! The model the chat will really use: the automation's own, else the project's, else the usual one.
  const settings = getSettings()
  const model = automationModel(settings, automation)
  if (await externalDestination(model)) throw new Error(computerTexts().errors.folderNotHere)
  return newFilesReport(automation.folder, since)
}

/**
 * The folder text as an attachment.
 *
 * @param folder - the watched folder
 * @param text - its new files
 * @returns the document sent with the request
 */
function folderDocument(folder: string, text: string): Attachment {
  return {
    nome: basename(folder).slice(0, 120) || 'Folder',
    testo: text.slice(0, DOCUMENT_MAX),
    tagliato: text.length > DOCUMENT_MAX
  }
}

/**
 * «Prova ora»: starts at once and does not count as a scheduled run, so no result is
 * recorded. The caller checks that the model is not already answering.
 *
 * @param automation - which one
 * @param now - the current moment
 * @returns the id of the chat being written
 */
export function runNow(automation: Automation, now = new Date()): string {
  const chat = prepareChat(automation, now)
  // The table is the answer. The model, when it fits, only adds a comment under it.
  if (isMonthClose(automation)) {
    const table = tableFor(automation, now)
    saveMonthClose(chat, automation, table, now)
    void commentOnTable(chat.id, chat.model, table).then(() => logMadeUp(automation, chat.id, now))
    return chat.id
  }
  saveConversation(chat)
  // Without a folder the reply starts at once, so `replyInProgress` is true as soon as this returns.
  if (!automation.folder) void writeWithinTime(automation, chat).then(() => logMadeUp(automation, chat.id, now))
  else
    void (async () => {
      let folderText: string | undefined
      try {
        const fresh = await newFolderText(automation, automation.folderSeen ?? automation.dal)
        // A test with nothing new still says so, instead of answering about nothing.
        folderText = fresh?.text ?? computerTexts().computer.files.noNewFiles(automation.folder!)
      } catch (error) {
        // Answering without the files would invent an answer: the chat goes away instead.
        recordError('automazione', error instanceof Error ? error.message : String(error))
        deleteConversation(chat.id)
        publish({ type: 'risincronizza' })
        return
      }
      await writeWithinTime(automation, chat, folderText)
      logMadeUp(automation, chat.id, now)
    })()
  return chat.id
}

/**
 * Writes a run made by hand into the history when it takes the place of a missed one: from then on the automation no
 * longer says it was missed.
 *
 * @param automation - as it was before the run
 * @param chatId - the chat it wrote
 * @param startedAt - when it began
 */
function logMadeUp(automation: Automation, chatId: string, startedAt: Date): void {
  const answer = getConversation(chatId)?.messages.at(-1)
  if (!automation.log?.at(-1)?.missed || !answer) return
  logRun(automation.id, startedAt.getTime(), Boolean(answer.error), chatId, answer.content)
  publish({ type: 'cambiato' })
}

/**
 * A fingerprint of an answer, blind to capitals and spaces, to tell whether two runs said the same.
 *
 * @param text - the answer
 * @returns a short hex string
 */
function fingerprint(text: string): string {
  return createHash('sha256').update(text.toLowerCase().replace(/\s+/g, ' ').trim()).digest('hex').slice(0, 32)
}

/**
 * Writes an attempt into the history of its automation, so it stays even if the chat is deleted
 * or was never kept.
 *
 * @param automationId - which automation
 * @param startedAt - when the attempt began, in milliseconds
 * @param failed - it ended with an error
 * @param chatId - the chat it wrote, if it stays in the list
 * @param text - the answer, for the preview
 */
function logRun(automationId: string, startedAt: number, failed: boolean, chatId?: string, text = ''): void {
  recordRun(automationId, {
    at: startedAt,
    durationMs: Math.max(0, Date.now() - startedAt),
    failed,
    ...(chatId ? { chatId } : {}),
    preview: text.replace(/\s+/g, ' ').trim().slice(0, RUN_PREVIEW_MAX)
  })
}

/** The automations as the schedule sees them: held back while a pause lasts. */
const scheduled = () => heldUntil(getAutomations(), getSettings().automationsPausedUntil)

/** The appointments seen waiting while Fioca was running, as `id:time`: missed, they were not for a computer off. */
const seenWaiting = new Set<string>()

/** Remembers which appointments are waiting now. */
function noteWaiting(now: Date): void {
  for (const automation of scheduled()) {
    const due = dueTime(automation, now)
    if (due) seenWaiting.add(`${automation.id}:${due.getTime()}`)
  }
}

/**
 * Writes into the history the runs that never started in time, and whether the computer was on.
 *
 * @param now - the current moment
 */
export function noteMissedRuns(now = new Date()): void {
  // ! Not while one is running: its line in the history is still to come, and it would be taken for missed.
  if (working) return
  let noted = false
  for (const automation of scheduled())
    for (const at of missedRuns(automation, now)) {
      // Who had already written the page of that day missed nothing.
      if (automation.id === DIARY_ID && wroteOn(localDay(new Date(at)))) continue
      const missed = seenWaiting.delete(`${automation.id}:${at}`) ? 'busy' : 'off'
      recordRun(automation.id, { at, durationMs: 0, failed: false, preview: '', missed })
      recordUnseen(automation.id, true)
      noted = true
    }
  if (noted) publish({ type: 'cambiato' })
}

/**
 * Prepares the morning sheet at its time, or reminds of the diary. They have no chat: the notice opens the sheet.
 *
 * @param run - the automation and its appointment
 * @param now - the current moment
 * @param onFinished - told when the page is ready
 */
async function runSheet(
  { automazione: automation, previsto: planned }: DueRun,
  now: Date,
  onFinished: (finished: Finished) => void
): Promise<void> {
  recordOutcome(automation.id, newAttempt(automation, planned, now))
  const startedAt = Date.now()
  if (automation.id === DIARY_ID) {
    recordOutcome(automation.id, { ...newAttempt(automation, planned, now), fatto: true })
    logRun(automation.id, startedAt, false, undefined, computerTexts().diary.onComputer)
    recordUnseen(automation.id, false)
    // Who has already written today is left in peace.
    if (!wroteOn(localDay(planned))) onFinished({ automazione: automation, chatId: '' })
    return publish({ type: 'cambiato' })
  }
  const text = await prepareMorning()
  recordOutcome(automation.id, { ...newAttempt(automation, planned, now), fatto: true })
  // A run missed before is made up for: nothing of it waits any more.
  recordUnseen(automation.id, false)
  // ! The history travels to the phone: it says that the page is ready, not what is on it.
  logRun(automation.id, startedAt, false, undefined, computerTexts().morning.onComputer)
  const signature = fingerprint(text)
  recordSignature(automation.id, signature)
  if (shouldAnnounce(automation, signature)) onFinished({ automazione: automation, chatId: '' })
  publish({ type: 'cambiato' })
}

/**
 * Runs the automation that is waiting, if it is time and the model is free.
 * One at a time: the others get their turn in later rounds.
 *
 * @param now - the current moment
 * @param onFinished - called when an answer is ready to be announced
 * @param inFront - whether the window is in front of the person
 */
export async function checkAutomations(
  now = new Date(),
  onFinished: (finished: Finished) => void = () => {},
  inFront: () => boolean = () => false
): Promise<void> {
  if (working || replyInProgress()) return
  const byEvent = scheduled().some((item) => item.attiva && item.beforeEvent)
  if (!byEvent && !nextDueRun(scheduled(), now)) return
  working = true
  let keepAwake: number | undefined
  try {
    // ! Before looking for the model: the page comes out also without it, only without its two lines.
    const sheet = nextDueRun(
      scheduled().filter(({ id }) => opensSheet(id)),
      now
    )
    if (sheet) return await runSheet(sheet, now, onFinished)
    // A model that does not respond does not count as an attempt: retried next round.
    if (!(await ollamaStatus(getSettings())).online || replyInProgress()) return
    // Read again: during the wait it may have been turned off or moved.
    let queue = scheduled()
    // The oldest appointment first; an event about to begin when no time is waiting.
    let eventRun = byEvent ? await upcomingEventRun(queue, now) : null
    let due = nextDueRun(queue, now) ?? eventRun
    if (replyInProgress()) return
    // On a low battery a heavy one is only put off, not counted as an attempt: it runs at the next round
    // with the charger in. The ones behind it in the queue are not held back with it.
    const battery = due ? await readBattery() : null
    while (due) {
      const waiting = shouldWaitForCharger(getSettings().waitForCharger, due.automazione, battery)
      if (due.automazione.waitingCharger !== waiting) {
        recordWaiting(due.automazione.id, waiting)
        publish({ type: 'cambiato' })
      }
      if (!waiting) break
      const skipped = due.automazione.id
      queue = queue.filter((item) => item.id !== skipped)
      if (eventRun?.automazione.id === skipped) eventRun = null
      due = nextDueRun(queue, now) ?? eventRun
    }
    if (!due) return
    const { automazione: automation, previsto: planned, event } = due
    // Once per event: written before the reply, so a failure does not make a card every minute.
    if (event) recordEventDone(automation.id, eventKey(event))
    keepAwake = powerSaveBlocker?.start('prevent-app-suspension')

    const fresh = await newFolderText(automation, automation.folderSeen ?? automation.dal).catch((error) => {
      // Counted as an attempt, or the same error would come back every minute.
      recordOutcome(automation.id, newAttempt(automation, planned, now))
      logRun(automation.id, Date.now(), true, undefined, error instanceof Error ? error.message : String(error))
      recordUnseen(automation.id, true)
      throw error
    })
    if (automation.folder && !fresh) {
      // Nothing new: the day counts as done and no empty chat is made.
      recordOutcome(automation.id, { ...newAttempt(automation, planned, now), fatto: true })
      publish({ type: 'cambiato' })
      return
    }
    const chat = prepareChat(automation, now)
    // The day it is written, not the scheduled one: caught up after midnight it carries today's
    // news, and older pages on the phone open that one with their button.
    if (automation.id === DIGEST_ID) chat.digestDel = localDay(now)
    saveConversation(chat)
    const attempt = newAttempt(automation, planned, now)
    recordOutcome(automation.id, attempt)
    const startedAt = Date.now()

    if (isMonthClose(automation)) {
      const table = tableFor(automation, now)
      saveMonthClose(chat, automation, table, now)
      await commentOnTable(chat.id, chat.model, table)
    } else await writeWithinTime(automation, chat, fresh?.text, event)

    const written = getConversation(chat.id)
    const answer = written?.messages.at(-1)
    // A chat deleted while writing leaves no line: whoever removed it wanted it gone.
    const retrying = Boolean(written && !(answer && !answer.error) && !event && hasAttemptsLeft(attempt.tentativi))
    if (written)
      logRun(automation.id, startedAt, Boolean(answer?.error), retrying ? undefined : chat.id, answer?.content)
    // Deleted while writing: whoever removed it does not want it again in a quarter of an hour.
    if (!written || (answer && !answer.error)) {
      recordOutcome(automation.id, { ...attempt, fatto: true })
      if (fresh) recordFolderSeen(automation.id, fresh.readUntil ?? now.getTime())
      // Stopped by hand before writing: there is nothing to announce.
      if (answer?.content.trim()) {
        const signature = fingerprint(answer.content)
        recordSignature(automation.id, signature)
        // ! The old fingerprint is the one in `automation`, read before this run.
        if (shouldAnnounce(automation, signature)) {
          // Opened while it was being written, and still in front: it has been seen.
          recordUnseen(automation.id, !(inFront() && getState().activeId === chat.id))
          onFinished({ automazione: automation, chatId: chat.id })
        }
      }
    } else if (!event && hasAttemptsLeft(attempt.tentativi)) {
      // It will be retried: the failed chat does not stay in the list.
      deleteConversation(chat.id)
      publish({ type: 'risincronizza' })
    }
    // Also while it is still to be tried again: who opens the sheet in the meantime finds it said.
    if (written && !(answer && !answer.error)) recordUnseen(automation.id, true)
    // Screens with the automations open read again how it went.
    publish({ type: 'cambiato' })
  } catch (error) {
    console.error('Automazione non riuscita:', error instanceof Error ? error.message : error)
    recordError('automazione', error instanceof Error ? error.message : String(error))
  } finally {
    if (keepAwake !== undefined) powerSaveBlocker.stop(keepAwake)
    working = false
  }
}

/**
 * Checks every minute, shortly after startup and after waking up.
 *
 * @param onFinished - passed to `checkAutomations`
 * @param inFront - passed to `checkAutomations`
 */
export function startAutomations(onFinished?: (finished: Finished) => void, inFront?: () => boolean): void {
  /** One check, with the current time. */
  const check = () => {
    // The same clock serves the expiry warnings: Fioca can stay open for weeks.
    if (noteExpiringChats()) publish({ type: 'risincronizza' })
    noteWaiting(new Date())
    noteMissedRuns()
    void checkAutomations(new Date(), onFinished, inFront)
    void warmForNextAutomation(new Date())
  }
  setInterval(check, 60_000)
  setTimeout(check, 15_000)
  // After waking up the network takes a few seconds to come back.
  powerMonitor.on('resume', () => setTimeout(check, 20_000))
}
