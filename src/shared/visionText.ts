/**
 * The answer of `native/vision-helper.swift`: one text per picture. Pure logic, no Electron.
 */
import { isObject, cutText } from './validate'

/** Longest text taken from one page: more than a page of any document holds. */
const PAGE_TEXT_MAX = 60_000

/**
 * Reads what the helper printed.
 *
 * @param stdout the helper's output
 * @param count how many pictures were given to it
 * @returns one text per picture, or null if the answer is not the expected one
 * @example parseVisionPages('{"pages":["a","b"]}', 2) // ['a', 'b']
 */
export function parseVisionPages(stdout: string, count: number): string[] | null {
  let data: unknown
  try {
    data = JSON.parse(stdout)
  } catch {
    return null
  }
  if (!isObject(data) || !Array.isArray(data.pages) || data.pages.length !== count) return null
  return data.pages.map((page) => cutText(page, PAGE_TEXT_MAX))
}
