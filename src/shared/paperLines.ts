/**
 * The lines of a photographed paper with where each one is, as `native/vision-helper.swift` reads them on the Mac: to
 * show the bit of the photo a date comes from. Logic only.
 */
import { MONTH_INDEX, datesWritten } from './monthClose'
import { PAPER_LINES_MAX } from './limits'
import { boundedText, isObject } from './validate'

/** Where something is on a photo: left, top, width and height, as parts of it from 0 to 1. */
export type PhotoBox = [number, number, number, number]

/** One line of a paper. */
export type PaperLine = { text: string; box: PhotoBox }

/**
 * Checks a place on a photo.
 *
 * @param value - not trusted
 * @returns it, or undefined when it is not on the photo
 */
export function photoBoxFrom(value: unknown): PhotoBox | undefined {
  if (!Array.isArray(value) || value.length !== 4) return undefined
  const box = value.map((part) => (typeof part === 'number' && Number.isFinite(part) ? part : -1))
  if (box.some((part) => part < -0.02 || part > 1.02) || box[2] <= 0 || box[3] <= 0) return undefined
  return box.map((part) => Math.min(1, Math.max(0, part))) as PhotoBox
}

/**
 * Reads what the helper printed.
 *
 * @param stdout - its output
 * @param count - how many pictures it was given
 * @returns the lines of each picture, or null when the answer is not the expected one
 */
export function parseVisionLines(stdout: string, count: number): PaperLine[][] | null {
  let data: unknown
  try {
    data = JSON.parse(stdout)
  } catch {
    return null
  }
  if (!isObject(data) || !Array.isArray(data.pages) || data.pages.length !== count) return null
  return data.pages.map((page) =>
    (Array.isArray(page) ? page : []).slice(0, PAPER_LINES_MAX).flatMap((line) => {
      const box = isObject(line) ? photoBoxFrom(line.box) : undefined
      const text = isObject(line) ? boundedText(line.text, 1000) : ''
      return box && text ? [{ text, box }] : []
    })
  )
}

/** The words of some photos, as the plain reading gives them. */
export const linesText = (pages: PaperLine[][]): string =>
  pages
    .map((lines) => lines.map(({ text }) => text).join('\n'))
    .join('\n\n')
    .trim()

/**
 * Whether a text names a day. Without its year («entro il 15 gennaio») it counts only when the caller says today, and
 * only for the next such day: the year is then the model's, and any other would be a guess.
 *
 * @param text - some words of a paper
 * @param day - `yyyy-MM-dd`
 * @param now - today, to take a day without its year; missing where a day must be written whole
 * @returns true when it is there. With another year beside it, it is another day
 */
export function namesDay(text: string, day: string, now?: Date): boolean {
  const [year, month, date] = day.split('-').map(Number)
  // «15-01-2027» is written with dashes too.
  const plain = text.replace(/\b(\d{1,2})-(\d{1,2})-(\d{4}|\d{2})\b/g, '$1/$2/$3')
  const dates = datesWritten(plain)
  if (dates.some((found) => found.year === year && found.month === month - 1 && found.day === date)) return true
  if (!now) return false
  const wanted = new Date(year, month - 1, date)
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  if (wanted < today || wanted >= new Date(now.getFullYear() + 1, now.getMonth(), now.getDate())) return false
  const names = Object.keys(MONTH_INDEX).filter((name) => MONTH_INDEX[name] === month - 1)
  const bare = new RegExp(
    `(?<![\\d/.])0?${date}(?:\\s?[°º])?(?:\\s+(?:${names.join('|')})(?!\\s+\\d{4})(?!\\p{L})|/0?${month}(?![\\d/.]))`,
    'iu'
  )
  return bare.test(plain)
}

/** The smallest place that holds two others. */
function around([ax, ay, aw, ah]: PhotoBox, [bx, by, bw, bh]: PhotoBox): PhotoBox {
  const [left, top] = [Math.min(ax, bx), Math.min(ay, by)]
  return [left, top, Math.max(ax + aw, bx + bw) - left, Math.max(ay + ah, by + bh) - top]
}

/**
 * Where a day is written: the line that also holds the words around it, or else the first that names it. A date that
 * starts at the end of a line and goes on in the next one is found too.
 *
 * @param pages - the lines of each photo
 * @param day - `yyyy-MM-dd`
 * @param words - the words of the paper about it, as the model copied them
 * @param now - today, for a date without its year
 * @returns the photo and the place, or null when it is not written there
 */
export function whereDay(
  pages: PaperLine[][],
  day: string,
  words: string,
  now: Date
): { photo: number; box: PhotoBox; line: string } | null {
  const about = new Set(words.toLowerCase().match(/\p{L}{4,}/gu) ?? [])
  const alike = (line: string) =>
    (line.toLowerCase().match(/\p{L}{4,}/gu) ?? []).filter((word) => about.has(word)).length
  const found = pages.flatMap((lines, photo) =>
    lines.flatMap((line, index) => {
      if (namesDay(line.text, day, now)) return [{ photo, box: line.box, line: line.text }]
      const next = lines[index + 1]
      return next && !namesDay(next.text, day, now) && namesDay(`${line.text} ${next.text}`, day, now)
        ? [{ photo, box: around(line.box, next.box), line: `${line.text} ${next.text}` }]
        : []
    })
  )
  return found.sort((a, b) => alike(b.line) - alike(a.line))[0] ?? null
}
