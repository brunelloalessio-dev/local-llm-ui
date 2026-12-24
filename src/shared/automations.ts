/** Automations: requests that start on their own. Here: when one is due, which one, and how it reads. */

import { automations as ITALIAN } from './lingue/it/automations'
import { LINGUE, TESTI, type Testi } from './lingue/index'
import { localDay } from './dayKey'
import { isDue, VALID_TIME, atTime, hasAttemptsLeft, digestPrompt, type RunOutcome } from './digest'
import { MODES, type Mode } from './types'
import {
  AUTOMATION_NOTES_MAX,
  AUTOMATION_PROMPT_MAX,
  FOLDER_PATH_MAX,
  MAX_AUTOMATIONS,
  EVENTS_DONE_MAX,
  EVENT_LEAD_MINUTES,
  MODEL_NAME_MAX,
  NAME_MAX,
  PROCEDURE_ID_MAX
} from './limits'
import { boundedText, oneLine, trimmedText } from './validate'
import { readRunLog, type RunRecord } from './automationLog'
import { isMonthDay, runsOn, type MonthDay } from './monthDay'

/** A saved automation. ! The field names are stored on disk and travel over the network. */
export type Automation = {
  id: string
  nome: string
  richiesta: string
  /** HH:MM. */
  ora: string
  /** Days of the week as in Date.getDay(): 0 is Sunday, 1 Monday. Not read when `monthDay` is set. */
  giorni: number[]
  /** Once a month, on this day, instead of the days of the week. Missing: weekly. */
  monthDay?: MonthDay
  /** Project the chat is created in. Empty: outside the projects. */
  quadernoId: string
  webSearch: boolean
  mode: Mode
  attiva: boolean
  /** Since when time and days apply: an earlier appointment is not made up for. */
  dal: number
  /** `giorno` is the day of the appointment, even if it was made up for after midnight. */
  esito?: RunOutcome
  /**
   * A folder of this computer whose new files are read at every run. The permission: chosen
   * only from the window, never from another device, and gone when the field is emptied.
   */
  folder?: string
  /** Until when the files of `folder` were already read, in milliseconds. Kept by the computer. */
  folderSeen?: number
  /** The notification comes only when the answer is different from the last run's. Missing: always. */
  onlyIfChanged?: boolean
  /** A fingerprint of the last answer, for `onlyIfChanged`. Kept by the computer. */
  answerSignature?: string
  /** Id of a procedure the request follows at every run. */
  procedureId?: string
  /** The model this automation answers with. Missing: the one the project gives its chats. */
  model?: string
  /**
   * The notes of this automation: what it keeps from one run to the next. The model rewrites them at
   * the end of a run (tool `aggiorna_taccuino`); the person can read and change them in the sheet.
   */
  notes?: string
  /** Put off because the battery is low: «waiting for the charger». Kept by the computer, cleared at the next run. */
  waitingCharger?: boolean
  /** The last attempts, oldest first, kept by the computer: a failed attempt or a deleted chat stays here. */
  log?: RunRecord[]
  /** Its last run waits to be looked at: an answer not opened yet, a failure, a run that was missed. Kept by the computer. */
  unseen?: true
  /** The notes as they were before the last change, so that one step can be undone. Kept by the computer. */
  notesBefore?: string
  /**
   * Starts this many minutes before each timed event of the Calendar instead of at `ora`. Missing: at `ora`.
   * ! Read only from the Mac's Calendar (or the private address), and never with the web on.
   */
  beforeEvent?: number
  /** The events already prepared for (`start|title`), newest last. Kept by the computer. */
  eventsDone?: string[]
}

/** An automation that is due, with the time it was meant to start. */
export type DueRun = {
  automazione: Automation
  previsto: Date
  /** Only for an automation that starts before an event: the event it is for. */
  event?: { title: string; start: string; location?: string }
}

/** An automation before it is saved: the computer adds `dal` and `esito`. */
export type ReadyAutomation = Omit<Automation, 'dal' | 'esito'>

/** The words of the automations in one language. */
export type AutomationTexts = Testi['automations']

/** The automation born from the morning digest: `digestTime` looks at this one. */
export const DIGEST_ID = 'digest'
const DIGEST_NAME = 'Digest del mattino'

/**
 * The appointment to run now, if there is one.
 *
 * @param automation The automation to check.
 * @param now Current time.
 * @returns The scheduled time still to be honoured, or null.
 */
export function dueTime(automation: Automation, now: Date): Date | null {
  const { attiva: active, ora: time, giorni: days, dal: since, esito: outcome, monthDay } = automation
  // One that starts before an event has no time of its own: `nextEventRun` finds its moment.
  if (!active || automation.beforeEvent || !VALID_TIME.test(time)) return null
  // Yesterday is checked too: the 23:00 one can still run after midnight.
  for (const back of [0, 1]) {
    const day = new Date(now)
    // Go back one calendar day, not 24 hours: with daylight saving they differ.
    day.setDate(day.getDate() - back)
    const scheduled = atTime(day, time)
    // Picking the time of the current minute makes it start; a past time waits for the next round.
    if (scheduled.getTime() + 60_000 <= since) continue
    if (runsOn(scheduled, days, monthDay) && isDue(scheduled, now, outcome)) return scheduled
  }
  return null
}

/** Order in which the days are shown: the week starts on Monday. */
export const WEEK_ORDER = [1, 2, 3, 4, 5, 6, 0]

/**
 * The automations as the schedule must see them during a pause: nothing before `pausedUntil`
 * starts, and what was missed meanwhile is not made up for.
 *
 * @param automations All the automations.
 * @param pausedUntil End of the pause in milliseconds; 0: no pause.
 * @returns The same automations, or copies whose `dal` is moved to the end of the pause.
 */
export function heldUntil(automations: Automation[], pausedUntil: number): Automation[] {
  // Also once the pause is over: the catch-up window of a run would otherwise take the slots just before its end.
  if (!(pausedUntil > 0)) return automations
  return automations.map((automation) => ({ ...automation, dal: Math.max(automation.dal, pausedUntil) }))
}

/** The text with its first letter in upper case. */
const capitalized = (text: string): string => text.charAt(0).toUpperCase() + text.slice(1)

/**
 * How often an automation repeats, in words.
 *
 * @param days Weekdays as in Date.getDay().
 * @param texts Words of the language.
 * @param monthDay The day of a monthly automation, which takes the place of the weekdays.
 * @returns The line to show, capitalised.
 * @example repeatLabel([1, 2, 3, 4, 5], italian) // 'Dal lunedì al venerdì'
 * @example repeatLabel([], italian, 'last') // 'L’ultimo giorno del mese'
 */
export function repeatLabel(days: number[], texts: AutomationTexts, monthDay?: MonthDay): string {
  if (typeof monthDay === 'number') return texts.monthly(monthDay)
  if (monthDay) return texts.monthDays[monthDay]
  /** True if the chosen days are exactly the expected ones. */
  const matches = (...expected: number[]) =>
    days.length === expected.length && expected.every((day) => days.includes(day))
  if (days.length === 7) return texts.everyDay
  if (matches(1, 2, 3, 4, 5)) return texts.mondayToFriday
  if (matches(6, 0)) return texts.weekend
  if (days.length === 1) return texts.every(texts.dayNames[days[0]])
  return capitalized(
    WEEK_ORDER.filter((day) => days.includes(day))
      .map((day) => texts.shortDays[day])
      .join(', ')
  )
}

/**
 * When the automation runs next, in words.
 *
 * @param automation The automation.
 * @param now Current time.
 * @param texts Words of the language.
 * @returns Off, today, tomorrow, a weekday name, or '' if no day is found.
 */
export function nextRunLabel(automation: Automation, now: Date, texts: AutomationTexts): string {
  const { attiva: active, ora: time, giorni: days, esito: outcome, monthDay } = automation
  if (!active) return texts.off
  if (automation.beforeEvent) return texts.beforeEventNext
  if (dueTime(automation, now)) return texts.asap
  // A monthly one may be up to two months away: today's one done, next month's day still to come.
  const horizon = monthDay === undefined ? 7 : 62
  for (let ahead = 0; ahead <= horizon; ahead += 1) {
    const day = new Date(now)
    day.setDate(day.getDate() + ahead)
    const scheduled = atTime(day, time)
    if (scheduled <= now || !runsOn(scheduled, days, monthDay)) continue
    // Held back by a pause: its `dal` is the end of the pause.
    if (scheduled.getTime() + 60_000 <= automation.dal) continue
    // Once a day: if today's one is done, moving the time does not start another.
    if (outcome?.giorno === localDay(scheduled) && (outcome.fatto || !hasAttemptsLeft(outcome.tentativi))) continue
    if (ahead > 7) return texts.onDate(scheduled)
    return ahead === 0 ? texts.today : ahead === 1 ? texts.tomorrow : capitalized(texts.dayNames[scheduled.getDay()])
  }
  return ''
}

/**
 * The line about the last automatic run: when it happened and whether it worked.
 *
 * @param automation Only its `esito` and its `log` are read.
 * @param now Current time, to say «today».
 * @param texts Words of the language.
 * @returns The line to show.
 */
export function lastRunLabel({ esito: outcome, log }: Automation, now: Date, texts: AutomationTexts): string {
  const last = log?.at(-1)
  // The history has the last word: it knows the missed ones, and those made by hand after them.
  if (last && last.at > (outcome?.quando ?? 0)) {
    const moment = texts.moment(new Date(last.at), localDay(new Date(last.at)) === localDay(now))
    if (last.missed) return texts.missedRun(moment, texts.missedWhy[last.missed])
    return last.failed ? texts.failedRun(moment) : texts.lastRun(moment)
  }
  if (!outcome) return texts.neverRun
  const when = new Date(outcome.quando)
  const moment = texts.moment(when, localDay(when) === localDay(now))
  return outcome.fatto ? texts.lastRun(moment) : texts.failedRun(moment)
}

/**
 * Only one runs at a time: the one waiting the longest, which is also the first to expire.
 *
 * @param automations All the automations.
 * @param now Current time.
 * @returns The one to start now, or null.
 */
export function nextDueRun(automations: Automation[], now: Date): DueRun | null {
  let chosen: DueRun | null = null
  for (const automation of automations) {
    const scheduled = dueTime(automation, now)
    if (scheduled && (!chosen || scheduled < chosen.previsto)) chosen = { automazione: automation, previsto: scheduled }
  }
  return chosen
}

/**
 * The outcome to write down when a run starts: not done yet.
 *
 * @param automation The automation starting.
 * @param scheduled Its scheduled time.
 * @param now Current time.
 * @returns The outcome with the attempt counter raised.
 */
export function newAttempt(automation: Automation, scheduled: Date, now: Date): RunOutcome {
  const day = localDay(scheduled)
  const previous = automation.esito?.giorno === day ? automation.esito.tentativi : 0
  return { giorno: day, tentativi: previous + 1, fatto: false, quando: now.getTime() }
}

/**
 * To be used when an automation is created or changed.
 * ! `dal` and `esito` are not taken from the writer: the first restarts if the automation
 * ! is new, is switched back on, or changes time or days.
 *
 * @param next What the user wrote.
 * @param previous The saved version, if there is one.
 * @param now Current time.
 * @returns The automation to store.
 */
export function readyToSave(next: Automation, previous: Automation | undefined, now: Date): Automation {
  const sameSchedule =
    previous &&
    (previous.attiva || !next.attiva) &&
    previous.ora === next.ora &&
    String(previous.giorni) === String(next.giorni) &&
    previous.monthDay === next.monthDay &&
    previous.beforeEvent === next.beforeEvent
  const sameFolder = previous?.folder === next.folder
  const {
    folderSeen: _writer,
    eventsDone: _done,
    notesBefore: _before,
    answerSignature: _signature,
    log: _log,
    unseen: _unseen,
    ...rest
  } = next
  const notes = next.notes ?? ''
  const wasNotes = previous?.notes ?? ''
  return {
    ...rest,
    dal: sameSchedule ? previous.dal : now.getTime(),
    esito: previous?.esito,
    // The computer's list stays even when the schedule restarts: an event is never prepared for twice.
    ...(previous?.eventsDone?.length ? { eventsDone: previous.eventsDone } : {}),
    // The history is the computer's: whoever writes the automation cannot change it.
    ...(previous?.log?.length ? { log: previous.log } : {}),
    ...(previous?.unseen ? { unseen: previous.unseen } : {}),
    // The step back is the computer's: a change of the notes keeps what they said before.
    ...(notes !== wasNotes
      ? { notesBefore: wasNotes || previous?.notesBefore }
      : previous?.notesBefore
        ? { notesBefore: previous.notesBefore }
        : {}),
    // The fingerprint is the computer's too, and a new request starts the comparison again.
    ...(previous?.answerSignature && previous.richiesta === next.richiesta
      ? { answerSignature: previous.answerSignature }
      : {}),
    // The reading mark is the computer's: a new folder starts again from the day it was chosen.
    ...(sameFolder && previous?.folderSeen
      ? { folderSeen: previous.folderSeen }
      : next.folder
        ? { folderSeen: now.getTime() }
        : {})
  }
}

/**
 * Reads a stored outcome, checking its shape.
 *
 * @returns The outcome, or undefined if anything is off.
 */
function readOutcome(value: unknown): RunOutcome | undefined {
  if (!value || typeof value !== 'object') return undefined
  const { giorno: day, tentativi: attempts, fatto: done, quando: when } = value as Partial<RunOutcome>
  if (typeof day !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(day)) return undefined
  if (!Number.isFinite(attempts) || !Number.isFinite(when)) return undefined
  return { giorno: day, tentativi: attempts!, fatto: done === true, quando: when! }
}

/**
 * Cleans an automation coming from disk or from outside. Without an id, a request,
 * a valid time and at least one day it is not an automation.
 *
 * @param value Anything.
 * @returns The automation with every field in range, or null.
 */
export function normalizeAutomation(value: unknown): Automation | null {
  if (!value || typeof value !== 'object') return null
  const row = value as Partial<Record<keyof Automation, unknown>>
  const id = trimmedText(row.id, 80)
  const prompt = trimmedText(row.richiesta, AUTOMATION_PROMPT_MAX)
  const time = trimmedText(row.ora, 5)
  const picked = Array.isArray(row.giorni) ? row.giorni : []
  const days = [0, 1, 2, 3, 4, 5, 6].filter((day) => picked.includes(day))
  if (!id || !prompt || !VALID_TIME.test(time) || !days.length) return null
  return {
    id,
    nome: oneLine(trimmedText(row.nome, 200), NAME_MAX) || 'Automazione',
    richiesta: prompt,
    ora: time,
    giorni: days,
    quadernoId: trimmedText(row.quadernoId, 80),
    webSearch: row.webSearch !== false,
    mode: MODES.find((entry) => entry.id === row.mode)?.id ?? 'chat',
    // When in doubt it stays off: nothing must start that nobody switched on.
    attiva: row.attiva === true,
    dal: Number.isFinite(row.dal) ? (row.dal as number) : 0,
    esito: readOutcome(row.esito),
    ...(trimmedText(row.folder, FOLDER_PATH_MAX) ? { folder: trimmedText(row.folder, FOLDER_PATH_MAX) } : {}),
    ...(isMonthDay(row.monthDay) ? { monthDay: row.monthDay } : {}),
    ...(readRunLog(row.log).length ? { log: readRunLog(row.log) } : {}),
    ...(EVENT_LEAD_MINUTES.some((minutes) => minutes === row.beforeEvent)
      ? { beforeEvent: row.beforeEvent as number }
      : {}),
    ...(Array.isArray(row.eventsDone) && row.eventsDone.length
      ? {
          eventsDone: row.eventsDone
            .map((key) => trimmedText(key, 300))
            .filter(Boolean)
            .slice(-EVENTS_DONE_MAX)
        }
      : {}),
    ...(row.onlyIfChanged === true ? { onlyIfChanged: true } : {}),
    ...(row.waitingCharger === true ? { waitingCharger: true } : {}),
    ...(row.unseen === true ? { unseen: true as const } : {}),
    ...(trimmedText(row.answerSignature, 64) ? { answerSignature: trimmedText(row.answerSignature, 64) } : {}),
    ...(boundedText(row.model, MODEL_NAME_MAX).trim() ? { model: boundedText(row.model, MODEL_NAME_MAX).trim() } : {}),
    ...(trimmedText(row.procedureId, PROCEDURE_ID_MAX)
      ? { procedureId: trimmedText(row.procedureId, PROCEDURE_ID_MAX) }
      : {}),
    ...(trimmedText(row.notes, AUTOMATION_NOTES_MAX) ? { notes: trimmedText(row.notes, AUTOMATION_NOTES_MAX) } : {}),
    ...(trimmedText(row.notesBefore, AUTOMATION_NOTES_MAX)
      ? { notesBefore: trimmedText(row.notesBefore, AUTOMATION_NOTES_MAX) }
      : {}),
    ...(Number.isFinite(row.folderSeen) && (row.folderSeen as number) > 0
      ? { folderSeen: row.folderSeen as number }
      : {})
  }
}

/**
 * Cleans a list of automations.
 *
 * @param value Anything.
 * @returns The valid ones, without repeated ids, at most `MAX_AUTOMATIONS`.
 */
export function normalizeAutomations(value: unknown): Automation[] {
  const seen = new Set<string>()
  const automations: Automation[] = []
  for (const item of Array.isArray(value) ? value : []) {
    const automation = normalizeAutomation(item)
    if (!automation || seen.has(automation.id)) continue
    seen.add(automation.id)
    automations.push(automation)
    if (automations.length === MAX_AUTOMATIONS) break
  }
  return automations
}

/**
 * The morning digest as the first automation, for data saved before automations existed.
 *
 * @param digestTime The old setting: a time, or empty if the digest was off.
 * @param last Outcome of the last digest.
 * @param withSources The base project has sites to read.
 */
export function automationFromDigest(
  digestTime: string,
  last: RunOutcome | undefined,
  withSources: boolean
): Automation {
  const active = VALID_TIME.test(digestTime)
  return {
    id: DIGEST_ID,
    nome: DIGEST_NAME,
    richiesta: digestPrompt(withSources),
    // When off no time was saved: use the one offered today when switching it on.
    ora: active ? digestTime : '07:30',
    giorni: [0, 1, 2, 3, 4, 5, 6],
    quadernoId: '',
    webSearch: true,
    mode: 'digest',
    attiva: active,
    // Zero: today's run, if it has not happened yet, is made up for as before.
    dal: 0,
    esito: last
  }
}

/**
 * `digestTime` for the Settings and for older pages: the time if the digest is on, else empty.
 */
export function digestTimeOf(automations: Automation[]): string {
  const digest = automations.find((automation) => automation.id === DIGEST_ID)
  return digest?.attiva ? digest.ora : ''
}

/** The ready-made automation that prepares the month's closing from a project's documents. */
export const MONTH_CLOSE_ID = 'pronta-chiusura-mese'
/** The ready-made automation that prepares the morning sheet. ! It writes no chat: the page stays in the window. */
export const MORNING_ID = 'pronta-mattino'

/**
 * The proposals shown switched off in the list. The id is fixed: once saved, a proposal
 * is not offered again even if renamed, and it comes back when deleted.
 */
export const READY_AUTOMATIONS: ReadyAutomation[] = [
  {
    id: MORNING_ID,
    ...ITALIAN.presets[MORNING_ID],
    ora: '07:00',
    giorni: [0, 1, 2, 3, 4, 5, 6],
    quadernoId: '',
    // The Calendar and the documents are on the page: weather and news are read by the program.
    webSearch: false,
    mode: 'chat',
    attiva: false
  },
  {
    id: 'pronta-notizie',
    ...ITALIAN.presets['pronta-notizie'],
    ora: '12:30',
    giorni: [0, 1, 2, 3, 4, 5, 6],
    quadernoId: '',
    webSearch: true,
    mode: 'chat',
    attiva: false
  },
  {
    id: 'pronta-settimana',
    ...ITALIAN.presets['pronta-settimana'],
    ora: '07:00',
    giorni: [1],
    quadernoId: '',
    // It is about personal facts, which must not end up in a search.
    webSearch: false,
    mode: 'chat',
    attiva: false
  },
  {
    id: 'pronta-novita',
    ...ITALIAN.presets['pronta-novita'],
    ora: '08:00',
    giorni: [1, 2, 3, 4, 5],
    quadernoId: '',
    webSearch: true,
    mode: 'chat',
    attiva: false,
    // Days with nothing new stay quiet.
    onlyIfChanged: true
  },
  {
    id: 'pronta-offerte',
    ...ITALIAN.presets['pronta-offerte'],
    ora: '09:00',
    giorni: [6],
    quadernoId: '',
    webSearch: true,
    mode: 'chat',
    attiva: false
  },
  {
    id: 'pronta-digest-settimana',
    ...ITALIAN.presets['pronta-digest-settimana'],
    // Sunday evening: the week is over and there is time to read.
    ora: '18:00',
    giorni: [0],
    quadernoId: '',
    webSearch: true,
    mode: 'chat',
    attiva: false
  },
  {
    id: 'pronta-pagina',
    ...ITALIAN.presets['pronta-pagina'],
    ora: '09:00',
    giorni: [1, 2, 3, 4, 5],
    quadernoId: '',
    webSearch: true,
    mode: 'chat',
    attiva: false,
    onlyIfChanged: true
  },
  {
    id: MONTH_CLOSE_ID,
    ...ITALIAN.presets[MONTH_CLOSE_ID],
    ora: '09:00',
    giorni: [1, 2, 3, 4, 5],
    // The last working day: the list arrives while there is still time to act on it.
    monthDay: 'lastWorkday',
    // Shown only with a project that has documents: `readyToShow` puts the first one here.
    quadernoId: '',
    // Policies and contracts must not end up in a web search.
    webSearch: false,
    mode: 'chat',
    attiva: false
  }
]

/** The mark of a ready-made request that still wants something from the person: `[…]`. */
const BLANK_MARK = /\[[^\]]*\]/

/**
 * Whether a ready-made automation wants something before it can be switched on: a blank to fill in (the
 * page to watch), or the project whose documents it reads.
 *
 * @param ready the proposal
 * @returns true when its request still holds a `[…]` to replace, or it is the month's closing
 */
export function needsInput(ready: Pick<ReadyAutomation, 'richiesta'> & { id?: string }): boolean {
  return BLANK_MARK.test(ready.richiesta) || ready.id === MONTH_CLOSE_ID
}

/**
 * The ready-made proposals that have not been saved yet.
 *
 * @param automations The saved ones.
 * @param texts Words of the language: name and request are written in it.
 * @param documentProjects The projects that have documents: the month's closing is offered only with one,
 *   and starts in the first.
 * @returns The proposals still to offer.
 */
export function readyToShow(
  automations: Automation[],
  texts: AutomationTexts,
  documentProjects: string[] = []
): ReadyAutomation[] {
  return READY_AUTOMATIONS.filter((ready) => !automations.some((automation) => automation.id === ready.id))
    .filter((ready) => ready.id !== MONTH_CLOSE_ID || documentProjects.length > 0)
    .map((ready) => ({
      ...ready,
      ...texts.presets[ready.id as keyof AutomationTexts['presets']],
      ...(ready.id === MONTH_CLOSE_ID ? { quadernoId: documentProjects[0] } : {})
    }))
}

/**
 * The small line under a proposal: one that does not run daily says so before being switched on.
 *
 * @returns The line to show.
 */
export function readyLine({ giorni: days, monthDay }: ReadyAutomation, texts: AutomationTexts): string {
  return days.length === 7 && monthDay === undefined
    ? texts.readyHint
    : texts.readyOn(texts.midSentence(repeatLabel(days, texts, monthDay)))
}

/** The digest, as long as it keeps its name in one of the languages, keeps its usual wording. */
function isOriginalDigest(automation: ReadyAutomation): boolean {
  return (
    automation.id === DIGEST_ID && LINGUE.some((language) => automation.nome === TESTI[language].automations.digestName)
  )
}

/**
 * The request of an automation in a language. Only the digest nobody has rewritten changes:
 * anything typed by hand stays as it is.
 *
 * @param automation The automation.
 * @param texts Words of the language.
 * @returns The request to show in the form, or to send.
 */
export function shownRequest(automation: ReadyAutomation, texts: AutomationTexts): string {
  if (automation.id === DIGEST_ID) {
    for (const withSources of [true, false]) {
      if (LINGUE.some((language) => automation.richiesta === TESTI[language].automations.digestRequest(withSources))) {
        return texts.digestRequest(withSources)
      }
    }
  }
  return automation.richiesta
}

/**
 * Title of the chat created by a run.
 *
 * @param automation The automation that ran.
 * @param when Day of the run.
 * @param texts Words of the language.
 * @returns The title.
 * @example chatTitle(automation, new Date(2026, 11, 8)) // 'Notizie a pranzo · 08/12'
 */
export function chatTitle(automation: Automation, when: Date, texts: AutomationTexts = TESTI.it.automations): string {
  const [, month, day] = localDay(when).split('-')
  const date = `${day}/${month}`
  return isOriginalDigest(automation) ? texts.digestTitle(date) : `${automation.nome} · ${date}`
}

/**
 * Text of the notification saying the answer is ready.
 *
 * @param automation The automation that ran.
 * @param texts Words of the language.
 * @returns The text of the notification.
 */
export function doneMessage(automation: Automation, texts: AutomationTexts): string {
  return isOriginalDigest(automation) ? texts.digestReady : texts.replyReady(automation.nome)
}

/**
 * The name to show. The digest is saved with an Italian name: as long as it keeps it, it is translated on screen.
 *
 * @param automation The automation.
 * @param texts Words of the language.
 * @returns The name for the screen.
 */
export function shownName(automation: ReadyAutomation, texts: AutomationTexts): string {
  return isOriginalDigest(automation) ? texts.digestName : automation.nome
}

/**
 * Whether the end of a run must be announced: always, unless the automation wants a notification only
 * for a different answer and this one is the same as the last.
 *
 * @param automation The automation that just ran.
 * @param signature The fingerprint of the new answer.
 * @returns false only for an unchanged answer of an automation that asked to hear about changes.
 * @example shouldAnnounce({ ...automation, onlyIfChanged: true, answerSignature: 'a' }, 'a') // false
 */
export function shouldAnnounce(automation: Automation, signature: string): boolean {
  return !automation.onlyIfChanged || automation.answerSignature !== signature
}
