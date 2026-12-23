/**
 * What is read on a paper by the model and by the Mac, put together: where the date is, and the numbers the two do not
 * agree on. Logic only.
 */
import { billTotal } from './bills'
import { amountsIn, settle, type Doubts } from './doubleReading'
import { noticesIn, type PagoPaNotice } from './pagoPa'
import type { PaperFacts } from './paper'
import { linesText, whereDay, type PaperLine, type PhotoBox } from './paperLines'
import { readReceipt } from './warranty'

/** The numbers of a second look by the model, where the Mac does not read. */
export type NumbersRead = { day: string; cents: number | null }

/** Doubts as they are kept: only those there are. */
function kept(cents?: number[], day?: string[]): { doubts?: Doubts } {
  return cents || day ? { doubts: { ...(cents && { cents }), ...(day && { day }) } } : {}
}

/**
 * The numbers of a letter or a bill, checked.
 *
 * @param facts - what the model read
 * @param pages - the lines the Mac read, or null where it does not (Windows)
 * @param again - what the model read the second time, when there are no lines
 * @param now - today
 * @returns the facts with the day and the sum to show, where the day is on the photo, and the doubts
 */
export function checkedFacts(
  facts: PaperFacts,
  pages: PaperLine[][] | null,
  again: NumbersRead | null,
  now = new Date()
): PaperFacts & { photo: number; box?: PhotoBox; doubts?: Doubts } {
  if (!pages) {
    // With no second look there is one reading only, and it is said.
    const cents = settle(facts.cents, again?.cents ?? null)
    const day = settle(facts.day || null, again?.day || null)
    return { ...facts, cents: cents.value, day: day.value ?? '', photo: 0, ...kept(cents.doubt, day.doubt) }
  }
  const text = linesText(pages)
  const place = facts.day ? whereDay(pages, facts.day, facts.words, now) : null
  const cents = settle(
    facts.cents === null ? null : billTotal(text),
    facts.cents,
    amountsIn(text).has(facts.cents ?? -1)
  )
  // ! A day the Mac does not find on the paper may be made up: it stays, in amber, to be looked at.
  const doubted = facts.day && !place ? [facts.day] : undefined
  return {
    ...facts,
    cents: cents.value,
    photo: place?.photo ?? 0,
    ...(place && { box: place.box }),
    ...kept(cents.doubt, doubted)
  }
}

/**
 * Puts on a paper the notice of its pagoPA code. The sum of the code is exact, but only for its own notice: it takes the
 * doubt away when someone read that sum on the paper too, when nobody read any, or when it is written on the paper and
 * the one that was read is not: a digit read wrong.
 * ! A sheet with instalments has many codes, and the photo may show just one of them: a code that says another sum than
 * the paper is a doubt, never the answer.
 *
 * @param read - what was read on the paper
 * @param payloads - what its QR codes hold
 * @param text - the words the Mac read on the paper
 * @returns the same, with the notice when it is clear which one it is
 */
export function withNotice<T extends { cents: number | null; doubts?: Doubts }>(
  read: T,
  payloads: string[],
  text = ''
): T & { doubts?: Doubts; notice?: PagoPaNotice } {
  const notices = noticesIn(payloads)
  const said = [...(read.doubts?.cents ?? []), ...(read.cents === null ? [] : [read.cents])]
  // Many codes and two readings of the sum: either may be the one of a code, so the person chooses.
  if (notices.length > 1 && read.doubts?.cents) return read
  const notice = notices.length === 1 ? notices[0] : notices.filter((one) => one.cents === read.cents)[0]
  // Two notices with the same sum: which one is not known.
  if (!notice || notices.filter((one) => one.cents === notice.cents).length > 1) return read
  const { doubts, ...rest } = read
  const written = amountsIn(text)
  const misread = written.has(notice.cents) && !said.some((cents) => written.has(cents))
  const unlike = said.length > 0 && !said.includes(notice.cents) && !misread ? [notice.cents, said[0]] : undefined
  return { ...rest, cents: notice.cents, notice, ...kept(unlike, doubts?.day) } as T & { notice: PagoPaNotice }
}

/**
 * The day and the total of a receipt, read twice.
 *
 * @param text - what the Mac read, or null where it does not (Windows)
 * @param seen - what the model read, or null when it could not look
 * @param now - today
 * @param again - what the model read the second time, when there is no text
 * @returns them, with the doubts
 */
export function checkedReceipt(
  text: string | null,
  seen: NumbersRead | null,
  now: Date,
  again: NumbersRead | null = null
): { day: string; cents: number | null; doubts?: Doubts } {
  const first = text === null ? { day: again?.day ?? '', cents: again?.cents ?? null } : readReceipt(text, now)
  if (!seen) return first
  // A purchase is never in the future: the model may take the end of an offer for its day.
  const seenDay = seen.day && new Date(`${seen.day}T00:00:00`) <= now ? seen.day : null
  const cents = settle(first.cents, seen.cents, text !== null && amountsIn(text).has(seen.cents ?? -1))
  const day = settle(first.day || null, seenDay)
  return { day: day.value ?? '', cents: cents.value, ...kept(cents.doubt, day.doubt) }
}
