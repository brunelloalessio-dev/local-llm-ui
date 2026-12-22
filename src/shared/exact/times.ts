/**
 * Times of the day for the model: what time it is in another time zone, and how long there is between two
 * times (with a break), or in a list of durations. The zones come from `Intl`, which brings its own copy of
 * the time zone database on Mac and on Windows, so summer time is right without a table of ours.
 */
import { EXACT_LIST_MAX, EXACT_PAUSE_MINUTES_MAX } from '../limits'
import { isText } from '../validate'
import { dateTool, InvalidDate, parseDay, type DateAnswer } from './dates'
import { spokenDate } from './spokenDate'

/** Names people use for a city, and the zone they mean. The key has no accents and no capitals. */
const CITIES: Record<string, string> = {
  londra: 'Europe/London',
  dublino: 'Europe/Dublin',
  lisbona: 'Europe/Lisbon',
  parigi: 'Europe/Paris',
  madrid: 'Europe/Madrid',
  berlino: 'Europe/Berlin',
  roma: 'Europe/Rome',
  italia: 'Europe/Rome',
  zurigo: 'Europe/Zurich',
  vienna: 'Europe/Vienna',
  bruxelles: 'Europe/Brussels',
  amsterdam: 'Europe/Amsterdam',
  stoccolma: 'Europe/Stockholm',
  oslo: 'Europe/Oslo',
  helsinki: 'Europe/Helsinki',
  atene: 'Europe/Athens',
  istanbul: 'Europe/Istanbul',
  mosca: 'Europe/Moscow',
  kiev: 'Europe/Kyiv',
  varsavia: 'Europe/Warsaw',
  'il cairo': 'Africa/Cairo',
  johannesburg: 'Africa/Johannesburg',
  'citta del capo': 'Africa/Johannesburg',
  nairobi: 'Africa/Nairobi',
  lagos: 'Africa/Lagos',
  dubai: 'Asia/Dubai',
  'tel aviv': 'Asia/Jerusalem',
  teheran: 'Asia/Tehran',
  mumbai: 'Asia/Kolkata',
  delhi: 'Asia/Kolkata',
  'nuova delhi': 'Asia/Kolkata',
  bangkok: 'Asia/Bangkok',
  singapore: 'Asia/Singapore',
  'hong kong': 'Asia/Hong_Kong',
  pechino: 'Asia/Shanghai',
  shanghai: 'Asia/Shanghai',
  seul: 'Asia/Seoul',
  tokyo: 'Asia/Tokyo',
  sydney: 'Australia/Sydney',
  melbourne: 'Australia/Melbourne',
  auckland: 'Pacific/Auckland',
  honolulu: 'Pacific/Honolulu',
  'new york': 'America/New_York',
  toronto: 'America/Toronto',
  chicago: 'America/Chicago',
  denver: 'America/Denver',
  'los angeles': 'America/Los_Angeles',
  'san francisco': 'America/Los_Angeles',
  vancouver: 'America/Vancouver',
  'citta del messico': 'America/Mexico_City',
  bogota: 'America/Bogota',
  lima: 'America/Lima',
  santiago: 'America/Santiago',
  'buenos aires': 'America/Argentina/Buenos_Aires',
  'san paolo': 'America/Sao_Paulo',
  'sao paulo': 'America/Sao_Paulo'
}

/** Lowercase, without accents and with single spaces: how the names of the cities are written above. */
const plain = (text: string): string => text.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, ' ')

/**
 * The city named in a sentence.
 *
 * @param value What the model passed as `testo`, not trusted.
 * @returns The name as it is in `CITIES`, the longest if there are more, or empty.
 * @example cityIn('Che ore sono a Città del Messico?') // 'citta del messico'
 */
function cityIn(value: unknown): string {
  const words = ` ${plain(isText(value) ? value : '').replace(/[^a-z0-9]+/g, ' ')} `
  return Object.keys(CITIES)
    .filter((city) => words.includes(` ${city} `))
    .reduce((longest, city) => (city.length > longest.length ? city : longest), '')
}

/** The words that mean «now» where a time of the day is expected. */
const NOW_WORDS = /^(adesso|ora|in questo momento|now)$/i

/** The time zone of this computer, the default of «here». */
const computerZone = (): string => Intl.DateTimeFormat().resolvedOptions().timeZone

/**
 * A time zone from what the model wrote: an IANA name (`America/New_York`), UTC, or a city by its common name.
 *
 * @param value What the model passed; empty means `fallback`.
 * @param fallback The zone to use when nothing is passed.
 * @returns The IANA name.
 * @throws InvalidDate When it is neither.
 */
function zoneOf(value: unknown, fallback: string): string {
  const text = isText(value) ? value.trim() : ''
  if (!text) return fallback
  const city = CITIES[plain(text)]
  for (const candidate of [text, city].filter(Boolean)) {
    try {
      new Intl.DateTimeFormat('en-US', { timeZone: candidate })
      return candidate
    } catch {
      // Not a zone: the next candidate, or the error below.
    }
  }
  throw new InvalidDate(
    `Fuso orario sconosciuto: «${text}». Usa un nome come Europe/London o America/New_York, oppure una città.`
  )
}

/** What the clocks of a zone read at an instant. */
type Wall = { year: number; month: number; day: number; hour: number; minute: number; offset: number }

/** The clocks of `zone` at `instant` (milliseconds), and how far they are from UTC, in minutes. */
function wallAt(zone: string, instant: number): Wall {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: zone,
    hourCycle: 'h23',
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
    hour: 'numeric',
    minute: 'numeric'
  }).formatToParts(new Date(instant))
  const get = (type: string): number => Number(parts.find((part) => part.type === type)?.value)
  const [year, month, day, hour, minute] = [get('year'), get('month'), get('day'), get('hour'), get('minute')]
  const minutes = Math.floor(instant / 60_000)
  return { year, month, day, hour, minute, offset: Date.UTC(year, month - 1, day, hour, minute) / 60_000 - minutes }
}

/** The instant when the clocks of `zone` read this time, or null if they never do (the hour that summer time skips). */
function instantOf(
  zone: string,
  year: number,
  month: number,
  day: number,
  hour: number,
  minute: number
): number | null {
  const asIfUtc = Date.UTC(year, month - 1, day, hour, minute)
  // The offset is looked up at a first guess, then again at the instant found: they differ near a change of hour.
  const first = asIfUtc - wallAt(zone, asIfUtc).offset * 60_000
  const instant = asIfUtc - wallAt(zone, first).offset * 60_000
  const back = wallAt(zone, instant)
  return back.hour === hour && back.minute === minute && back.day === day ? instant : null
}

/** «UTC+1», «UTC+5:30», «UTC-4». */
function utcLabel(offset: number): string {
  const sign = offset < 0 ? '-' : '+'
  const hours = Math.floor(Math.abs(offset) / 60)
  const minutes = Math.abs(offset) % 60
  return `UTC${sign}${hours}${minutes ? `:${String(minutes).padStart(2, '0')}` : ''}`
}

/** 2026-12-17 15:00. */
const stamp = (wall: Wall): string =>
  `${wall.year}-${String(wall.month).padStart(2, '0')}-${String(wall.day).padStart(2, '0')} ` +
  `${String(wall.hour).padStart(2, '0')}:${String(wall.minute).padStart(2, '0')}`

/**
 * Reads a time of day written as 8:45, 8.45, 8h45 or 17.
 *
 * @param value What the model wrote.
 * @param name The name of the field, for the error.
 * @returns Minutes since midnight; 24:00 is 1440.
 * @throws InvalidDate If it is not a time.
 */
function parseTime(value: unknown, name: string, dot = true): number {
  const match = (dot ? /^(\d{1,2})(?:[:.hH](\d{2}))?$/ : /^(\d{1,2})(?:[:hH](\d{2}))?$/).exec(
    String(value ?? '').trim()
  )
  const hours = Number(match?.[1])
  const minutes = Number(match?.[2] ?? 0)
  if (!match || minutes > 59 || hours > 24 || (hours === 24 && minutes > 0))
    throw new InvalidDate(`«${name}» deve essere un orario come 8:45 o 17:20.`)
  return hours * 60 + minutes
}

/** «7 ore e 35 minuti», «1 ora», «45 minuti». */
function hoursAndMinutes(total: number): string {
  const hours = Math.floor(total / 60)
  const minutes = total % 60
  const h = `${hours} ${hours === 1 ? 'ora' : 'ore'}`
  const m = `${minutes} ${minutes === 1 ? 'minuto' : 'minuti'}`
  return hours && minutes ? `${h} e ${m}` : hours ? h : m
}

/** The answer for a number of minutes: in hours and minutes, and in decimal hours for a timesheet. */
const span = (minutes: number): DateAnswer => ({
  minuti: minutes,
  ore_e_minuti: hoursAndMinutes(minutes),
  ore_decimali: Math.round((minutes / 60) * 100) / 100
})

/** What time it is in another zone: the clocks of one zone at a time, read in another. */
function zoneConversion(args: Record<string, unknown>, now: Date, home: string): DateAnswer {
  const from = zoneOf(args.da_fuso, home)
  // With no zone at all, a city left in the text is the one that was asked (gemma4 does this).
  const to = zoneOf(args.a_fuso || (args.da_fuso ? '' : cityIn(args.testo)), home)
  let instant = now.getTime()
  let note = ''
  const timeGiven = args.ora !== undefined && args.ora !== null && args.ora !== ''
  if (timeGiven && !NOW_WORDS.test(String(args.ora).trim())) {
    const minutes = parseTime(args.ora, 'ora')
    if (minutes >= 24 * 60) throw new InvalidDate('«ora» va da 00:00 a 23:59.')
    // Without a day, «today» is the day it is now in the zone the time is given in.
    const here = wallAt(from, now.getTime())
    const day =
      args.data === undefined || args.data === '' || args.data === 'oggi'
        ? new Date(Date.UTC(here.year, here.month - 1, here.day))
        : parseDay(args.data, now)
    const found = instantOf(
      from,
      day.getUTCFullYear(),
      day.getUTCMonth() + 1,
      day.getUTCDate(),
      Math.floor(minutes / 60) % 24,
      minutes % 60
    )
    if (found === null)
      throw new InvalidDate(`A ${from} quell’ora non esiste: è l’ora che il cambio all’ora legale salta.`)
    instant = found
    // The hour that summer time ends is on the clocks twice: the first one is taken.
    const earlier = wallAt(from, found - 3_600_000)
    if (earlier.hour === Math.floor(minutes / 60) % 24 && earlier.minute === minutes % 60) {
      instant = found - 3_600_000
      note = 'Quell’ora capita due volte (finisce l’ora legale): ho preso la prima.'
    }
  }
  // ! With one side left out and the other one being this computer, the answer would be «here → here»:
  // ! gemma4 then asked the same thing again and again. Saying what is missing lets it ask right.
  const leftOut = !isText(args.da_fuso) || !args.da_fuso.trim() || !isText(args.a_fuso) || !args.a_fuso.trim()
  if (from === to && leftOut)
    throw new InvalidDate(
      `I due fusi sono uguali (${from}). Per l’ora di un’altra città metti il suo fuso in a_fuso ` +
        '(per New York: America/New_York); per un’ora data in un’altra città, mettilo in da_fuso.'
    )
  const start = wallAt(from, instant)
  const end = wallAt(to, instant)
  const difference = (end.offset - start.offset) / 60
  return {
    da: { fuso: from, orario: stamp(start), utc: utcLabel(start.offset) },
    a: { fuso: to, orario: stamp(end), utc: utcLabel(end.offset) },
    differenza_ore: difference,
    nota:
      (note ? `${note} ` : '') +
      `Dove sono le ${stamp(start).slice(11)} di ${from}, a ${to} sono le ${stamp(end).slice(11)}` +
      (stamp(start).slice(0, 10) === stamp(end).slice(0, 10) ? '' : ` del ${stamp(end).slice(0, 10)}`) +
      '. L’ora legale è già contata.'
  }
}

/** Hours between two times of the day, with a break taken off; or the sum of a list of durations. */
function hours(args: Record<string, unknown>, now: Date): DateAnswer {
  if (Array.isArray(args.durate)) {
    if (!args.durate.length || args.durate.length > EXACT_LIST_MAX)
      throw new InvalidDate(`«durate» deve avere da 1 a ${EXACT_LIST_MAX} elementi.`)
    const total = args.durate.reduce<number>((sum, item) => {
      // A plain number is hours; 1:45 and 1h45 are hours and minutes.
      const text = String(item ?? '').trim()
      return sum + (/^\d+$/.test(text) ? Number(text) * 60 : parseTime(text, 'durate', false))
    }, 0)
    return { ...span(total), voci: args.durate.length }
  }
  const start =
    args.da === undefined || args.da === '' ? now.getHours() * 60 + now.getMinutes() : parseTime(args.da, 'da')
  const end = parseTime(args.a, 'a')
  const pause = args.pausa_minuti === undefined ? 0 : Number(args.pausa_minuti)
  if (!Number.isInteger(pause) || pause < 0 || pause > EXACT_PAUSE_MINUTES_MAX)
    throw new InvalidDate(`«pausa_minuti» deve essere un numero intero di minuti, da 0 a ${EXACT_PAUSE_MINUTES_MAX}.`)
  const overnight = end < start
  const total = end - start + (overnight ? 24 * 60 : 0) - pause
  if (total < 0) throw new InvalidDate('La pausa è più lunga del tempo tra i due orari.')
  const notes = [
    ...(overnight ? ['La fine è il giorno dopo.'] : []),
    ...(args.da === undefined || args.da === '' ? ['Senza «da» è partito dall’ora di adesso.'] : [])
  ]
  return {
    da: `${String(Math.floor(start / 60) % 24).padStart(2, '0')}:${String(start % 60).padStart(2, '0')}`,
    a: `${String(Math.floor(end / 60) % 24).padStart(2, '0')}:${String(end % 60).padStart(2, '0')}`,
    pausa_minuti: pause,
    ...span(total),
    ...(notes.length ? { nota: notes.join(' ') } : {})
  }
}

/**
 * Whether a sentence passed to `interpreta` asks what time it is now in another city, not for a date.
 * ! Without this «adesso a New York» was read as «adesso», and the answer was the time here, said as if it were there.
 *
 * @param text What the model passed as `testo`.
 * @param today Now, on this computer.
 * @returns True when a city is named and the only time in the sentence is now.
 */
function asksTimeElsewhere(text: unknown, today: Date): boolean {
  if (!cityIn(text)) return false
  const { letto } = spokenDate(text, today)
  return isText(letto) ? NOW_WORDS.test(letto.trim()) : /\b(adesso|ora|ore|orario|now|time)\b/i.test(String(text))
}

/**
 * The entry point of `calcola_data`: the day operations of `dates.ts`, plus `interpreta`, `fuso` and `ore`.
 *
 * @param args What the model passed: `operazione` is `differenza`, `aggiungi`, `giorno`, `prossimo`, `festivita`, `interpreta`, `fuso` or `ore`.
 * @param today The day «oggi» means, from the computer's clock; its time is «adesso».
 * @param home The time zone of «here»; the computer's own by default.
 * @returns The answer, or an `errore` that says what to fix; never an exception for bad input.
 * @example dateOrTimeTool({ operazione: 'ore', da: '8:45', a: '17:20', pausa_minuti: 60 }, new Date()) // 7 ore e 35 minuti
 */
export function dateOrTimeTool(args: Record<string, unknown>, today: Date, home: string = computerZone()): DateAnswer {
  if (args.operazione === 'interpreta' && !asksTimeElsewhere(args.testo, today)) return spokenDate(args.testo, today)
  if (!['fuso', 'ore', 'interpreta'].includes(String(args.operazione))) return dateTool(args, today)
  try {
    return args.operazione === 'ore' ? hours(args, today) : zoneConversion(args, today, home)
  } catch (error) {
    if (error instanceof InvalidDate) return { errore: error.message }
    throw error
  }
}
