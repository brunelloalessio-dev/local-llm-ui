/**
 * Exact calendar arithmetic for the model: differences, additions, weekdays and the
 * Italian holidays. Dates are plain days (year, month, day) computed in UTC, so the
 * time zone and daylight saving never move a result by a day.
 */
import { EXACT_DAYS_MAX } from '../limits'

/** What the tool hands back. The model reads it as JSON. */
export type DateAnswer = Record<string, unknown>

export const WEEKDAYS = ['domenica', 'lunedì', 'martedì', 'mercoledì', 'giovedì', 'venerdì', 'sabato']
const MONTHS = [
  'gennaio',
  'febbraio',
  'marzo',
  'aprile',
  'maggio',
  'giugno',
  'luglio',
  'agosto',
  'settembre',
  'ottobre',
  'novembre',
  'dicembre'
]
const DAY_MS = 86_400_000

/** A mistake in what the model passed, as opposed to a bug of ours. */
export class InvalidDate extends Error {}

/** A day as a UTC midnight: the only form dates take inside this file. */
const utc = (year: number, month: number, day: number): Date => new Date(Date.UTC(year, month, day))

/** True if `date` really is that day (31 February rolls over, so it fails). */
function isReal(date: Date, year: number, month: number, day: number): boolean {
  return date.getUTCFullYear() === year && date.getUTCMonth() === month && date.getUTCDate() === day
}

/**
 * Reads a day written as 2026-12-25, 25/12/2026 or 25-12-2026, or the words oggi, domani, ieri.
 *
 * @param value What the model wrote.
 * @param today The day «oggi» means.
 * @returns The day.
 * @throws InvalidDate If it is not a real day.
 */
export function parseDay(value: unknown, today: Date): Date {
  const text = typeof value === 'string' ? value.trim().toLowerCase() : ''
  const base = utc(today.getFullYear(), today.getMonth(), today.getDate())
  if (text === 'oggi' || text === 'today') return base
  if (text === 'domani' || text === 'tomorrow') return new Date(base.getTime() + DAY_MS)
  if (text === 'ieri' || text === 'yesterday') return new Date(base.getTime() - DAY_MS)
  const iso = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(text)
  const italian = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/.exec(text)
  const parts = iso ? [iso[1], iso[2], iso[3]] : italian ? [italian[3], italian[2], italian[1]] : null
  if (!parts)
    throw new InvalidDate(
      `Data non valida: «${String(value)}». Scrivila come 2026-12-25 (anno-mese-giorno), oppure oggi, domani, ieri.`
    )
  const [year, month, day] = parts.map(Number)
  const date = utc(year, month - 1, day)
  if (!isReal(date, year, month - 1, day)) throw new InvalidDate(`Il giorno «${String(value)}» non esiste.`)
  return date
}

/** 2026-12-25. */
export const iso = (date: Date): string => date.toISOString().slice(0, 10)

/** «venerdì 25 dicembre 2026». */
export const long = (date: Date): string =>
  `${WEEKDAYS[date.getUTCDay()]} ${date.getUTCDate()} ${MONTHS[date.getUTCMonth()]} ${date.getUTCFullYear()}`

/** The same day, `days` later (negative: earlier). */
const plusDays = (date: Date, days: number): Date => new Date(date.getTime() + days * DAY_MS)

/**
 * Easter Sunday of a year, by the Gregorian algorithm of Meeus, Jones and Butcher.
 *
 * @param year A year from 1583.
 * @returns The day.
 */
export function easter(year: number): Date {
  const a = year % 19
  const b = Math.floor(year / 100)
  const c = year % 100
  const d = Math.floor(b / 4)
  const e = b % 4
  const f = Math.floor((b + 8) / 25)
  const g = Math.floor((b - f + 1) / 3)
  const h = (19 * a + b - d - g + 15) % 30
  const i = Math.floor(c / 4)
  const k = c % 4
  const l = (32 + 2 * e + 2 * i - h - k) % 7
  const m = Math.floor((a + 11 * h + 22 * l) / 451)
  const month = Math.floor((h + l - 7 * m + 114) / 31)
  const day = ((h + l - 7 * m + 114) % 31) + 1
  return utc(year, month - 1, day)
}

/**
 * The national holidays of Italy in a year. Local patron saints are not included.
 *
 * @param year A year from 1583.
 * @returns Day and name, in order.
 */
function italianHolidays(year: number): { date: Date; name: string }[] {
  const fixed: [number, number, string][] = [
    [0, 1, 'Capodanno'],
    [0, 6, 'Epifania'],
    [3, 25, 'Festa della Liberazione'],
    [4, 1, 'Festa del Lavoro'],
    [5, 2, 'Festa della Repubblica'],
    [7, 15, 'Ferragosto'],
    [10, 1, 'Ognissanti'],
    [11, 8, 'Immacolata Concezione'],
    [11, 25, 'Natale'],
    [11, 26, 'Santo Stefano']
  ]
  const days = fixed.map(([month, day, name]) => ({ date: utc(year, month, day), name }))
  const pasqua = easter(year)
  days.push({ date: pasqua, name: 'Pasqua' }, { date: plusDays(pasqua, 1), name: 'Lunedì dell’Angelo (Pasquetta)' })
  return days.sort((a, b) => a.date.getTime() - b.date.getTime())
}

/** The name of the holiday that falls on `date`, if any. */
function holidayOn(date: Date): string | undefined {
  return italianHolidays(date.getUTCFullYear()).find((holiday) => holiday.date.getTime() === date.getTime())?.name
}

/** True on a Monday to Friday that is not a national holiday. */
const isWorkday = (date: Date): boolean => ![0, 6].includes(date.getUTCDay()) && !holidayOn(date)

/** Whole days from `from` to `to` (negative when `to` is earlier). */
const daysBetween = (from: Date, to: Date): number => Math.round((to.getTime() - from.getTime()) / DAY_MS)

/** Reads an integer the model passed, or 0 if it left it out. */
function whole(value: unknown, name: string): number {
  if (value === undefined || value === null || value === '') return 0
  const number = typeof value === 'string' ? Number(value) : value
  if (typeof number !== 'number' || !Number.isInteger(number) || Math.abs(number) > EXACT_DAYS_MAX) {
    throw new InvalidDate(`«${name}» deve essere un numero intero, non troppo grande.`)
  }
  return number
}

/**
 * Adds months and years keeping the day of the month; where the month is shorter the
 * last day is used (31 January plus one month is 28 February).
 */
function plusMonths(date: Date, months: number): Date {
  const total = date.getUTCFullYear() * 12 + date.getUTCMonth() + months
  const year = Math.floor(total / 12)
  const month = total - year * 12
  const last = utc(year, month + 1, 0).getUTCDate()
  return utc(year, month, Math.min(date.getUTCDate(), last))
}

/** Calendar difference as years, months and days, from the earlier day to the later. */
function span(from: Date, to: Date): { anni: number; mesi: number; giorni: number } {
  let months = (to.getUTCFullYear() - from.getUTCFullYear()) * 12 + to.getUTCMonth() - from.getUTCMonth()
  if (plusMonths(from, months) > to) months -= 1
  return { anni: Math.floor(months / 12), mesi: months % 12, giorni: daysBetween(plusMonths(from, months), to) }
}

/** The working days between two days, the first excluded and the last included. */
function workdaysBetween(from: Date, to: Date): number {
  if (daysBetween(from, to) > EXACT_DAYS_MAX)
    throw new InvalidDate('Intervallo troppo lungo per contare i giorni lavorativi.')
  let count = 0
  for (let day = plusDays(from, 1); day <= to; day = plusDays(day, 1)) if (isWorkday(day)) count += 1
  return count
}

/** `date` moved by `n` working days. */
function plusWorkdays(date: Date, n: number): Date {
  const step = n < 0 ? -1 : 1
  let left = Math.abs(n)
  let day = date
  while (left > 0) {
    day = plusDays(day, step)
    if (isWorkday(day)) left -= 1
  }
  return day
}

/** What one day is: weekday, week of the year, day of the year, holiday. */
function describeDay(date: Date): DateAnswer {
  const year = date.getUTCFullYear()
  const thursday = plusDays(date, 4 - (date.getUTCDay() || 7))
  const week = Math.ceil((daysBetween(utc(thursday.getUTCFullYear(), 0, 1), thursday) + 1) / 7)
  const leap = utc(year, 1, 29).getUTCMonth() === 1
  return {
    data: iso(date),
    testo: long(date),
    giorno_settimana: WEEKDAYS[date.getUTCDay()],
    settimana_iso: week,
    giorno_dell_anno: daysBetween(utc(year, 0, 0), date),
    anno_bisestile: leap,
    festivo: holidayOn(date) ?? (date.getUTCDay() === 0 ? 'domenica' : null)
  }
}

/**
 * The entry point of the date tool.
 *
 * @param args What the model passed: `operazione` is `differenza`, `aggiungi`, `giorno`, `prossimo` or `festivita`.
 * @param today The day «oggi» means, from the computer's clock.
 * @returns The answer, or an `errore` that says what to fix; never an exception for bad input.
 * @example dateTool({ operazione: 'aggiungi', data: '2026-01-31', mesi: 1 }, new Date()) // data: 2026-02-28
 */
export function dateTool(args: Record<string, unknown>, today: Date): DateAnswer {
  try {
    switch (args.operazione) {
      case 'differenza': {
        // A model often asks «days to Christmas» with only `data`: that is the end, counted from today.
        const onlyData = args.da === undefined && args.a === undefined && args.data !== undefined
        // `data` with `a` is the start; `data` alone is the end, counted from today.
        const from = parseDay(onlyData ? 'oggi' : (args.da ?? (args.a !== undefined ? args.data : undefined)), today)
        // `da` and `data` without `a`: the model put the end day in `data`.
        const to = parseDay(onlyData ? args.data : (args.a ?? (args.da !== undefined ? args.data : undefined)), today)
        const [early, late] = from <= to ? [from, to] : [to, from]
        return {
          giorni: daysBetween(from, to),
          settimane: `${Math.floor(Math.abs(daysBetween(from, to)) / 7)} e ${Math.abs(daysBetween(from, to)) % 7} giorni`,
          calendario: span(early, late),
          giorni_lavorativi: workdaysBetween(early, late),
          nota: 'giorni_lavorativi: lunedì-venerdì senza festività nazionali, primo giorno escluso e ultimo compreso. giorni è negativo se «a» viene prima di «da».'
        }
      }
      case 'aggiungi': {
        const start = parseDay(args.data ?? 'oggi', today)
        const workdays = whole(args.giorni_lavorativi, 'giorni_lavorativi')
        const moved = plusMonths(
          plusDays(start, whole(args.giorni, 'giorni') + whole(args.settimane, 'settimane') * 7),
          whole(args.mesi, 'mesi') + whole(args.anni, 'anni') * 12
        )
        const result = workdays ? plusWorkdays(moved, workdays) : moved
        if (result.getUTCFullYear() < 1583 || result.getUTCFullYear() > 9999)
          throw new InvalidDate('Il risultato cade fuori dagli anni 1583-9999.')
        return { data: iso(result), testo: long(result) }
      }
      case 'giorno':
        return describeDay(parseDay(args.data ?? 'oggi', today))
      case 'prossimo': {
        const wanted = WEEKDAYS.findIndex(
          (name) =>
            name.normalize('NFD').replace(/[̀-ͯ]/g, '') ===
            String(args.giorno_settimana ?? '')
              .toLowerCase()
              .normalize('NFD')
              .replace(/[̀-ͯ]/g, '')
        )
        if (wanted < 0)
          throw new InvalidDate(
            '«giorno_settimana» deve essere lunedì, martedì, mercoledì, giovedì, venerdì, sabato o domenica.'
          )
        const from = parseDay(args.data ?? 'oggi', today)
        const result = plusDays(from, ((wanted - from.getUTCDay() + 6) % 7) + 1)
        return {
          data: iso(result),
          testo: long(result),
          nota: 'Il primo giorno dopo «data», che non è mai il giorno stesso.'
        }
      }
      case 'festivita': {
        const year = Number(args.anno ?? today.getFullYear())
        if (!Number.isInteger(year) || year < 1583 || year > 9999)
          throw new InvalidDate('«anno» deve essere un anno da 1583 in poi.')
        return {
          anno: year,
          festivita: italianHolidays(year).map(({ date, name }) => ({
            data: iso(date),
            giorno: WEEKDAYS[date.getUTCDay()],
            nome: name
          })),
          nota: 'Sono le feste nazionali. Il santo patrono della città non c’è.'
        }
      }
      default:
        return {
          errore: '«operazione» deve essere differenza, aggiungi, giorno, prossimo, festivita, interpreta, fuso o ore.'
        }
    }
  } catch (error) {
    if (error instanceof InvalidDate) return { errore: error.message }
    throw error
  }
}
