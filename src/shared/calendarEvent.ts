/**
 * An event the model proposes for the Mac's Calendar. It is only a proposal: nothing is written
 * until the user presses «Add» on the card under the answer.
 */
import { EVENT_MAX_MINUTES, EVENT_NOTES_MAX, EVENT_TITLE_MAX } from './limits'
import { isObject, oneLine, trimmedText } from './validate'
import type { Overlap } from './eventOverlap'
import type { CalendarChoice } from './calendarChoice'

/** The name of the tool the model calls. */
export const EVENT_TOOL = 'proponi_evento'

/** The tool that proposes a reminder for the Reminders app: same card, same click. */
export const REMINDER_TOOL = 'proponi_promemoria'

/** How often an event or a reminder comes back. */
export const REPEATS = ['daily', 'weekly', 'monthly', 'yearly'] as const

export type Repeat = (typeof REPEATS)[number]

/** What the model writes in the field `ripeti`, in the language of the prompts. */
const MODEL_REPEATS: Record<string, Repeat> = {
  ogni_giorno: 'daily',
  ogni_settimana: 'weekly',
  ogni_mese: 'monthly',
  ogni_anno: 'yearly'
}

/** The values the model may pass, for the tool's definition. */
export const REPEAT_WORDS = Object.keys(MODEL_REPEATS)

/** How long before an event the Calendar warns, in minutes. */
export const ALERTS = [15, 60, 1440] as const

export type Alert = (typeof ALERTS)[number]

/** What the model writes in the field `avviso`, in the language of the prompts. */
const MODEL_ALERTS: Record<string, Alert> = { '15_minuti': 15, '1_ora': 60, giorno_prima: 1440 }

/** The values the model may pass for the alert, for the tool's definition. */
export const ALERT_WORDS = Object.keys(MODEL_ALERTS)

/**
 * Reads an alert chosen on the card.
 *
 * @param value - not trusted: a number of minutes, as text or number
 * @returns the alert, or undefined for none
 * @example alertOf('60') // 60
 */
export const alertOf = (value: unknown): Alert | undefined => ALERTS.find((item) => String(item) === String(value))

/**
 * The alerts that fit an event: one for all day only warns the day before.
 *
 * @param allDay - whether the event lasts all day
 * @returns the alerts to offer on the card
 */
export const alertsFor = (allDay: boolean): readonly Alert[] => (allDay ? [1440] : ALERTS)

/**
 * How many minutes before the start the alert sounds. An all-day event starts at midnight, so «the day
 * before» is at nine in the morning of the day before, as the Calendar does by itself.
 *
 * @param event - the proposal
 * @returns the minutes before the start, or null without an alert
 * @example alertMinutes({ allDay: true, alert: 1440 }) // 900
 */
export function alertMinutes(event: Pick<EventProposal, 'allDay' | 'alert'>): number | null {
  if (!event.alert) return null
  return event.allDay ? 900 : event.alert
}

/**
 * Reads a repetition chosen on the card.
 *
 * @param value - not trusted
 * @returns the repetition, or undefined for none
 */
export const repeatOf = (value: unknown): Repeat | undefined => REPEATS.find((item) => item === value)

/** The repetition of a call of the model, as a part of the proposal. */
const repeatPart = (args: Record<string, unknown>): { repeat?: Repeat } => {
  const repeat = MODEL_REPEATS[trimmedText(args.ripeti, 20)]
  return repeat ? { repeat } : {}
}

/**
 * The alert of a call of the model, as a part of the proposal; an all-day event only takes «the day before».
 *
 * @param args - the arguments of the call, not trusted
 * @param allDay - whether the event lasts all day
 * @returns the part to spread into the proposal
 */
const alertPart = (args: Record<string, unknown>, allDay: boolean): { alert?: Alert } => {
  const alert = MODEL_ALERTS[trimmedText(args.avviso, 20)]
  return alert && alertsFor(allDay).includes(alert) ? { alert } : {}
}

/** The event as it is saved on the message and shown on the card. Local time, no zone. */
export type EventProposal = {
  title: string
  /** `yyyy-MM-dd HH:mm`, or `yyyy-MM-dd` for an all-day event. */
  start: string
  end: string
  allDay: boolean
  location?: string
  notes?: string
  /** A reminder for the Reminders app, not an event: `start` is its due day (and time), `end` equals `start`. */
  reminder?: boolean
  /** It comes back; the person can change it on the card before adding. */
  repeat?: Repeat
  /** Minutes before the start at which the Calendar warns; events only, changeable on the card. */
  alert?: Alert
  /** The calendar (or reminder list) picked on the card; missing: the default one. */
  calendarId?: string
  /** Its name, to say where it went. */
  calendarTitle?: string
  /**
   * The confirmation opens an `.ics` file instead of writing to the Mac's Calendar.
   * Set by the computer that is not a Mac, and only used to choose the words on the card.
   */
  opensFile?: boolean
}

/** The proposal and what was decided about it. */
export type EventOnMessage = {
  proposal: EventProposal
  state: 'proposed' | 'added' | 'dropped'
  /** Appointments already in the calendar at the same time, read when the card was made. */
  overlaps?: Overlap[]
  /** The calendars, or lists, it can go into, when there is more than one. */
  calendars?: CalendarChoice[]
  /**
   * The card can also go as the other kind (a reminder as an event, or back), with these calendars or
   * lists. Set on the first event only, by cards Fioca builds itself, such as the month-end deadlines.
   */
  other?: { calendars?: CalendarChoice[] }
}

/** The two kinds of card: Reminders or Calendar. */
export type CardKind = 'reminder' | 'event'

/**
 * Reads a kind chosen on the card.
 *
 * @param value - not trusted
 * @returns the kind, or undefined to keep the proposed one
 */
export const cardKindOf = (value: unknown): CardKind | undefined =>
  value === 'reminder' || value === 'event' ? value : undefined

/** What the helper answers to a creation. */
export type CreationResult =
  | { ok: true; calendar: string }
  | { error: 'denied' | 'restricted' | 'timeout' | 'bad-args' | 'no-calendar' | 'internal' }

const WHEN = /^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{1,2}):(\d{2}))?$/

/**
 * Reads a day, with or without a time, as minutes since the epoch of its own wall clock.
 * Uses UTC only as a calculator, so daylight saving never shifts the result.
 *
 * @param value - `yyyy-MM-dd` or `yyyy-MM-dd HH:mm`
 * @returns the minutes and whether a time was given, or null for a date that does not exist
 */
export function wallClock(value: unknown): { minutes: number; timed: boolean } | null {
  const match = WHEN.exec(trimmedText(value, 20))
  if (!match) return null
  const [year, month, day] = [Number(match[1]), Number(match[2]), Number(match[3])]
  const timed = match[4] !== undefined
  const hour = timed ? Number(match[4]) : 0
  const minute = timed ? Number(match[5]) : 0
  if (hour > 23 || minute > 59) return null
  const date = new Date(Date.UTC(year, month - 1, day, hour, minute))
  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) return null
  return { minutes: date.getTime() / 60_000, timed }
}

/**
 * Writes minutes from `wallClock` back as text.
 *
 * @param minutes - minutes since the epoch of the wall clock
 * @param allDay - leave the time out
 * @returns `yyyy-MM-dd` or `yyyy-MM-dd HH:mm`
 */
export function wallText(minutes: number, allDay: boolean): string {
  const iso = new Date(minutes * 60_000).toISOString()
  return allDay ? iso.slice(0, 10) : `${iso.slice(0, 10)} ${iso.slice(11, 16)}`
}

/**
 * Reads what the model passed to the tool.
 *
 * @param args - the arguments of the call, not trusted
 * @returns the proposal, or the reason it cannot be used, which goes back to the model
 * @example eventFromArgs({ titolo: 'Dentista', inizio: '2026-12-10 09:30', durata_minuti: 45 }) // ends at 10:15
 */
export function eventFromArgs(args: Record<string, unknown>): { proposal: EventProposal } | { errore: string } {
  const title = oneLine(args.titolo, EVENT_TITLE_MAX)
  if (!title) return { errore: 'Manca il titolo (campo titolo).' }
  const start = wallClock(args.inizio)
  if (!start)
    return { errore: 'L’inizio deve essere nel formato aaaa-mm-gg oppure aaaa-mm-gg HH:MM, con una data che esiste.' }
  const allDay = args.tutto_il_giorno === true || !start.timed
  const place = oneLine(args.luogo, EVENT_TITLE_MAX)
  const notes = trimmedText(args.note, EVENT_NOTES_MAX)
  let end = start.minutes
  if (allDay) {
    if (args.fine !== undefined && args.fine !== null && args.fine !== '') {
      const last = wallClock(args.fine)
      if (!last) return { errore: 'La fine deve essere una data aaaa-mm-gg.' }
      end = Math.floor(last.minutes / 1440) * 1440
    }
    const first = Math.floor(start.minutes / 1440) * 1440
    if (end < first) return { errore: 'La fine non può essere prima dell’inizio.' }
    const event = build(title, wallText(first, true), wallText(end, true), true, place, notes)
    return { proposal: { ...event, ...repeatPart(args), ...alertPart(args, true) } }
  }
  if (args.fine !== undefined && args.fine !== null && args.fine !== '') {
    const last = wallClock(args.fine)
    if (!last?.timed) return { errore: 'La fine deve essere nel formato aaaa-mm-gg HH:MM.' }
    end = last.minutes
  } else {
    const asked = Number(args.durata_minuti)
    const length = Number.isFinite(asked) && asked > 0 ? Math.round(asked) : 60
    end = start.minutes + Math.min(length, EVENT_MAX_MINUTES)
  }
  if (end <= start.minutes) return { errore: 'La fine deve essere dopo l’inizio.' }
  if (end - start.minutes > EVENT_MAX_MINUTES)
    return { errore: 'Un evento dura al massimo un giorno: per più giorni usa tutto_il_giorno.' }
  const event = build(title, wallText(start.minutes, false), wallText(end, false), false, place, notes)
  return { proposal: { ...event, ...repeatPart(args), ...alertPart(args, false) } }
}

/**
 * Puts the parts together, leaving out an empty place or notes.
 *
 * @returns the proposal
 */
function build(
  title: string,
  start: string,
  end: string,
  allDay: boolean,
  location: string,
  notes: string
): EventProposal {
  return { title, start, end, allDay, ...(location ? { location } : {}), ...(notes ? { notes } : {}) }
}

/**
 * Reads what the model passed to the reminder tool.
 *
 * @param args - the arguments of the call, not trusted
 * @returns the proposal (a reminder: `start` and `end` are the due day or moment), or the reason it cannot be used
 * @example reminderFromArgs({ titolo: 'Chiamare Marco', quando: '2026-12-10 15:00' }) // due 15:00, with an alert
 */
export function reminderFromArgs(args: Record<string, unknown>): { proposal: EventProposal } | { errore: string } {
  const title = oneLine(args.titolo, EVENT_TITLE_MAX)
  if (!title) return { errore: 'Manca il titolo (campo titolo).' }
  const due = wallClock(args.quando)
  if (!due)
    return { errore: 'Il quando deve essere nel formato aaaa-mm-gg oppure aaaa-mm-gg HH:MM, con una data che esiste.' }
  const text = wallText(due.minutes, !due.timed)
  const notes = trimmedText(args.note, EVENT_NOTES_MAX)
  const reminder = build(title, text, text, !due.timed, '', notes)
  return { proposal: { ...reminder, reminder: true, ...repeatPart(args) } }
}

/**
 * Reads the helper's answer to a creation. Anything else becomes `internal`.
 *
 * @param text - the helper's stdout
 * @returns the result
 */
export function parseCreation(text: string): CreationResult {
  try {
    const value: unknown = JSON.parse(text.trim().split('\n').pop() ?? '')
    if (isObject(value)) {
      if (value.ok === true) return { ok: true, calendar: oneLine(value.calendar, EVENT_TITLE_MAX) }
      const error = value.error
      if (
        error === 'denied' ||
        error === 'restricted' ||
        error === 'timeout' ||
        error === 'bad-args' ||
        error === 'no-calendar'
      )
        return { error }
    }
  } catch {
    /* falls through */
  }
  return { error: 'internal' }
}
