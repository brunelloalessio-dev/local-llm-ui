/** What a cell's number stands for, from its format. */
export type CellKind = 'number' | 'percent' | 'date' | 'duration'

/**
 * Tells what a number format shows.
 *
 * @param id Number of the format; those below 164 are built into Excel.
 * @param code The format as written in the file, for the others.
 * @returns The kind of value.
 * @example kindOfFormat(164, 'dd/mm/yyyy') // 'date'
 */
export function kindOfFormat(id: number, code = ''): CellKind {
  if (!code) {
    if (id === 9 || id === 10) return 'percent'
    if (id === 46) return 'duration'
    return (id >= 14 && id <= 22) || id === 45 || id === 47 ? 'date' : 'number'
  }
  if (/\[h+\]/i.test(code)) return 'duration'
  // Quoted words, [colours] and escaped characters would look like date letters.
  const bare = code.replace(/"[^"]*"|\[[^\]]*\]|\\.|_.|\*./g, '')
  if (bare.includes('%')) return 'percent'
  return /[ymdhs]/i.test(bare) ? 'date' : 'number'
}

/**
 * Writes a number of a cell the way it is meant: a date as a date, not as a count of days.
 *
 * @param raw The number as stored.
 * @param kind From `kindOfFormat`.
 * @param from1904 The workbook counts days from 1904, as old Mac files do.
 * @returns Dates as `2026-03-15`, times as `08:30`; the stored text if it is not a number.
 */
export function formatNumber(raw: string, kind: CellKind, from1904 = false): string {
  const value = Number(raw)
  if (!raw.trim() || !Number.isFinite(value)) return raw
  /** Without rounding, 0.1+0.2 would be written with all its leftovers. */
  const clean = (number: number) => String(Number(number.toPrecision(15)))
  if (kind === 'percent') return `${clean(value * 100)}%`
  if (kind === 'number' || value < 0) return clean(value)
  const seconds = Math.round(value * 86_400)
  /** Two digits, as in a clock. */
  const two = (number: number) => String(number).padStart(2, '0')
  /** Minutes, with the seconds only when there are some. */
  const rest = `${two(Math.floor(seconds / 60) % 60)}${seconds % 60 ? `:${two(seconds % 60)}` : ''}`
  if (kind === 'duration') return `${Math.floor(seconds / 3600)}:${rest}`
  const time = `${two(Math.floor(seconds / 3600) % 24)}:${rest}`
  if (value < 1) return time
  // Day 25569 is 1 January 1970; the 1904 system starts 1462 days later.
  const day = new Date((Math.floor(seconds / 86_400) - 25569 + (from1904 ? 1462 : 0)) * 86_400_000)
  if (Number.isNaN(day.getTime())) return clean(value)
  const date = day.toISOString().slice(0, 10)
  return seconds % 86_400 ? `${date} ${time}` : date
}
