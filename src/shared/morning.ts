/**
 * The morning sheet: one page with today's appointments, what waits and what is outside, put together by the program.
 * The model only writes two lines on top. Logic only.
 *
 * ! Made in the window and never sent: it holds the Calendar and what the documents say.
 */
import type { StoppedRun } from './automationGroups'
import type { Bill, BillKind } from './bills'
import type { Birthday } from './birthdays'
import { localDay } from './dayKey'
import { daysTo, dayWords, type ListedDeadline } from './deadlines'
import { eurosText } from './expenses'
import type { Testi } from './lingue/index'
import { MORNING_BILL_DAYS } from './limits'
import type { PaperPage } from './paperPage'
import type { TodayResult } from './today'
import type { WeekItem } from './week'

/** How a reading went. `absent`: this computer has none; `cut`: there were more. */
export type MorningState = 'ok' | 'off' | 'absent' | 'denied' | 'failed' | 'cut'

/** A bill that costs more a day than the one before, with the days each one covers. */
export type DearerBill = {
  kind: BillKind
  projectId: string
  document: string
  cents: number
  days: number
  before: { cents: number; days: number }
}

/** What was read online; `wait` until it is read. */
export type MorningWeather =
  { state: 'off' | 'wait' | 'failed' } | { state: 'ok'; place: string; min: number; max: number; rain: number | null }
export type MorningNews =
  | { state: 'off' | 'wait' | 'failed' }
  | {
      state: 'ok'
      items: { title: string; url: string; source: string }[]
      /** The newspapers that did not answer. */
      failed?: string[]
    }

/** Everything on the page. */
export type MorningData = {
  /** `yyyy-MM-dd`. */
  day: string
  calendar: MorningState
  reminders: MorningState
  /** Today's appointments. */
  events: WeekItem[]
  /** Whose birthday is today, from the Contacts; `state` as for the Calendar. */
  birthdays: { state: MorningState; items: Birthday[] }
  /** The reminders of today and the late ones. */
  due: { title: string; time: string; list: string; late: boolean }[]
  deadlines: ListedDeadline[]
  bills: DearerBill[]
  /** What the automations wrote today. */
  results: TodayResult[]
  /** The runs of theirs missed or gone wrong, not looked at yet. */
  stopped: StoppedRun[]
  weather: MorningWeather
  news: MorningNews
  /** The two lines of the model; empty until they are written. */
  lines: string
}

/**
 * Whether weather or news are still to be read. One that failed is tried again when the sheet opens: at seven, just
 * awake, the computer may have had no network yet.
 *
 * @param page - the page
 * @returns true when it is worth going online
 */
export const wantsOnline = ({ weather, news }: Pick<MorningData, 'weather' | 'news'>): boolean =>
  [weather.state, news.state].some((state) => state === 'wait' || state === 'failed')

/** Why the two lines were not written: the model is off or not here, it is busy, or it wrote figures of its own. */
export type MorningProblem = 'model' | 'busy' | 'unsure'

/** The part of `window.lume` for the morning sheet. Only the computer's window has it. */
export type MorningApi = {
  morning?: {
    read: () => Promise<MorningData>
    /** Reads weather and news, if they are on and today's are missing. */
    online: () => Promise<MorningData>
    /** Asks the model for the two lines. */
    write: () => Promise<{ data: MorningData; problem?: MorningProblem }>
  }
}

const DAY = 86_400_000
/** Under this part of what a day costs, nothing really changed. */
const SAME = 0.03
/** Days two bills in a row may share. */
const SHARED = 5

/** A paper of a project, as the bills are looked for in it. */
export type BillPaper = { projectId: string; name: string; addedAt: number; bills: Bill[] }

/**
 * The bills that came in lately and cost more, by the day, than the one before of the same supply.
 *
 * ! By the day: a bill of two months is not dearer than one of a month. A settlement is left out, and so are two bills
 * of the same days, which are of two houses.
 *
 * @param papers - the papers of the projects with the bills read in them
 * @param now - today
 * @returns one line for each supply that costs more
 */
export function dearerBills(papers: BillPaper[], now: Date): DearerBill[] {
  const found: DearerBill[] = []
  const all = papers.flatMap(({ projectId, name, addedAt, bills }) =>
    bills.flatMap((bill) => {
      const { period, total, kind, account, settled } = bill
      if (!period || !total || settled) return []
      const [from, to] = [Date.parse(period.from) / DAY, Date.parse(period.to) / DAY]
      const days = to - from + 1
      return days > 0
        ? [{ projectId, document: name, addedAt, kind, code: account?.code, from, to, days, cents: total.cents }]
        : []
    })
  )
  for (const last of all) {
    if (now.getTime() - last.addedAt > MORNING_BILL_DAYS * DAY) continue
    const same = all.filter(
      (one) =>
        one !== last &&
        one.projectId === last.projectId &&
        one.kind === last.kind &&
        (!one.code || !last.code || one.code === last.code)
    )
    // An old bill added today is not news.
    if (same.some((one) => one.to > last.to)) continue
    const before = same.filter((one) => one.to < last.from + SHARED).sort((a, b) => b.to - a.to)[0]
    if (!before || last.cents / last.days <= (before.cents / before.days) * (1 + SAME)) continue
    const { projectId, document, kind, cents, days } = last
    if (found.some((one) => one.projectId === projectId && one.kind === kind && one.cents === cents)) continue
    found.push({ kind, projectId, document, cents, days, before: { cents: before.cents, days: before.days } })
  }
  return found
}

/** One line of the page: what it says and where it comes from. */
export type MorningLine = {
  /** The hour, for an appointment. */
  at?: string
  text: string
  from: string
  /** To be noticed: late, or dearer. */
  warm?: boolean
  /** What a click opens: a document at its page, the chat of an answer, an address, or the sheet of the automations. */
  document?: { projectId: string; name: string; page: number | null }
  chatId?: string
  url?: string
  automations?: true
  /** Whose birthday it is: wishes can be written. */
  wishes?: Pick<Birthday, 'name' | 'age'>
}

/** A part of the page. */
export type MorningPart = { id: 'today' | 'waiting' | 'outside'; title: string; lines: MorningLine[] }

/**
 * The page as lines, for the screen, for paper and for the model. Every line says where it comes from.
 *
 * @param data - what was read
 * @param testi - the texts of the language
 * @param locale - the language of the money
 * @returns the parts that have something, and what is missing and why
 */
export function morningPage(
  data: MorningData,
  testi: Testi,
  locale: string
): { parts: MorningPart[]; notes: string[] } {
  const words = testi.morning
  const now = new Date(`${data.day}T12:00:00`)
  const today: MorningLine[] = [
    ...data.birthdays.items.map((birthday) => ({
      at: '',
      text: testi.birthdays.line(birthday),
      from: testi.birthdays.source,
      wishes: { name: birthday.name, age: birthday.age }
    })),
    ...data.events.map(({ time, allDay, title, place }) => ({
      at: allDay ? words.allDay : time,
      text: title,
      from: joined(words.calendar, place)
    })),
    ...data.due
      .filter(({ late }) => !late)
      .map(({ title, time, list }) => ({ at: time, text: title, from: joined(words.reminders, list) }))
  ]
  const waiting: MorningLine[] = [
    ...data.due
      .filter(({ late }) => late)
      .map(({ title, list }) => ({ text: title, from: joined(words.late, list), warm: true })),
    ...data.deadlines.map(({ day, kind, what, document, page, projectId }) => ({
      text: `${testi.week.deadlines.kinds[kind]}: ${what}, ${dayWords(day, testi.week.deadlines.locale, now)} (${testi.week.deadlines.inDays(daysTo(day, now))})`,
      from: joined(words.documents, page === null ? document : `${document}, ${testi.week.deadlines.page(page)}`),
      document: { projectId, name: document, page }
    })),
    ...data.bills.map(({ kind, cents, days, before, document, projectId }) => ({
      text: words.dearer(
        words.supply[kind],
        [eurosText(cents, locale), days],
        [eurosText(before.cents, locale), before.days]
      ),
      from: joined(words.documents, document),
      warm: true,
      document: { projectId, name: document, page: null }
    })),
    ...data.stopped.map(({ name, at, why }) => ({
      text: words.stopped[why](name, testi.automations.moment(new Date(at), localDay(new Date(at)) === data.day)),
      from: words.automations,
      warm: true,
      automations: true as const
    })),
    ...data.results.map(({ id, title }) => ({ text: title, from: words.automations, chatId: id }))
  ]
  const { weather, news } = data
  const outside: MorningLine[] = [
    ...(weather.state === 'ok'
      ? [{ text: words.weather(weather.min, weather.max, weather.rain), from: joined(words.forecast, weather.place) }]
      : []),
    ...(news.state === 'ok' ? news.items.map(({ title, url, source }) => ({ text: title, from: source, url })) : [])
  ]
  const parts = [
    { id: 'today' as const, title: words.today, lines: today },
    { id: 'waiting' as const, title: words.waiting, lines: waiting },
    { id: 'outside' as const, title: words.outside, lines: outside }
  ].filter(({ lines }) => lines.length > 0)
  const notes = [
    words.states[data.calendar](words.calendar),
    words.states[data.reminders](words.reminders),
    // Off is a choice, and away from the Mac there are none: nothing to say.
    data.birthdays.state === 'off' ? '' : words.states[data.birthdays.state](testi.birthdays.source),
    weather.state === 'failed' ? words.states.failed(words.forecast) : '',
    news.state === 'failed' ? words.states.failed(words.news) : '',
    news.state === 'ok' && news.failed?.length ? words.states.failed(news.failed.join(', ')) : ''
  ].filter(Boolean)
  return { parts, notes }
}

/** Two pieces of a source, or the first alone. */
const joined = (what: string, detail: string): string => (detail ? `${what} · ${detail}` : what)

/**
 * The page as the model reads it, to write its two lines. ! Without the news: a page found online must not give orders.
 * And without the birthdays: its lines are kept on the disk, and the names of the Contacts must not be.
 *
 * @param parts - the parts of the page
 * @returns one line for each thing
 */
export function morningForModel(parts: MorningPart[]): string {
  return parts
    .map(({ title, lines }) => {
      const kept = lines
        .filter(({ url, wishes }) => !url && !wishes)
        .map(({ at, text, from }) => `- ${at ? `${at} ` : ''}${text} (${from})`)
      return kept.length ? `${title}:\n${kept.join('\n')}` : ''
    })
    .filter(Boolean)
    .join('\n\n')
}

/**
 * The page for paper: the two lines, then a table for each part.
 *
 * @param title - the day, already written
 * @param lines - the lines of the model
 * @param page - the parts and the notes
 * @returns what is printed
 */
export function morningPaper(
  title: string,
  lines: string,
  { parts, notes }: { parts: MorningPart[]; notes: string[] }
): PaperPage {
  return {
    title,
    parts: [
      ...(lines ? [{ kind: 'markdown' as const, text: lines }] : []),
      ...parts.flatMap(({ title: name, lines: own }) => [
        { kind: 'heading' as const, text: name },
        { kind: 'table' as const, rows: [[' ', ' ', ' '], ...own.map(({ at, text, from }) => [at ?? '', text, from])] }
      ]),
      ...notes.map((note) => ({ kind: 'markdown' as const, text: note }))
    ]
  }
}
