/**
 * A date said in words, made exact for the model: «martedì prossimo alle 15», «tra tre settimane», «next friday».
 * chrono-node reads Italian and English; the program, not the model, counts the days. Nothing is looked up or sent.
 */
import * as chrono from 'chrono-node'
import { SPOKEN_DATE_MAX } from '../limits'
import { oneLine } from '../validate'
import { iso, long, WEEKDAYS, type DateAnswer } from './dates'

/**
 * A day as the other operations write it, from a local date: the plain day, its weekday and its long form.
 *
 * @param date - the local date chrono found
 * @returns the ISO day and the same as a UTC midnight, which the helpers of `dates.ts` read
 */
function dayOf(date: Date): { day: string; utc: Date } {
  const utc = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()))
  return { day: iso(utc), utc }
}

/**
 * The same sentence in the forms chrono reads.
 * ! It drops the time, without a word, in two ways people write every day: «ore 9», and «alle 15 a casa», where
 * ! «15 a» looks like «15 a.m.».
 *
 * @param said - what the person wrote, on one line
 * @returns the sentence with «alle 9», and a comma between a time and a place
 * @example readable('domani ore 9 a casa') // 'domani alle 9, a casa'
 */
const readable = (said: string): string =>
  said
    .replace(/(?<!\d )(?<!\p{L})(d?alle )?ore (?=\d)/giu, (_, before?: string) => before ?? 'alle ')
    .replace(/(?<!\p{L})(alle \d{1,2}(?:[:.]\d{2})?) (?=ad? \p{L})/giu, '$1, ')

/**
 * Reads a date said in words.
 *
 * @param text - what the person wrote, as the model passes it
 * @param today - now, on this computer: «martedì» means the next one after it
 * @returns the day (`data`), the time (`ora`) when one was said, the end of a period (`fino_a`), or an `errore`
 * @example spokenDate('martedì prossimo alle 15', new Date(2026, 11, 20)) // { data: '2026-12-22', ora: '15:00', … }
 */
export function spokenDate(text: unknown, today: Date): DateAnswer {
  const said = readable(oneLine(text, SPOKEN_DATE_MAX))
  if (!said)
    return { errore: 'Manca «testo»: la data come la dice chi scrive, per esempio «martedì prossimo alle 15».' }
  const options = { forwardDate: true }
  const found = chrono.it.parse(said, today, options)[0] ?? chrono.en.parse(said, today, options)[0]
  if (!found) return { errore: `Non trovo una data in «${said}». Chiedi il giorno preciso, scritto come 2026-12-25.` }
  const start = found.start.date()
  const { day, utc } = dayOf(start)
  const answer: DateAnswer = {
    data: day,
    ...(found.start.isCertain('hour')
      ? { ora: `${String(start.getHours()).padStart(2, '0')}:${String(start.getMinutes()).padStart(2, '0')}` }
      : {}),
    giorno_settimana: WEEKDAYS[utc.getUTCDay()],
    testo: long(utc)
  }
  if (found.end) answer.fino_a = dayOf(found.end.date()).day
  answer.letto = found.text
  return answer
}
