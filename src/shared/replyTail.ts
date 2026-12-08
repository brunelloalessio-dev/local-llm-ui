/**
 * Reads the JSON the model writes after an answer: facts to remember, follow-up
 * questions and the chat title.
 *
 * @param raw Model output, which may have text around the JSON.
 * @returns Trimmed and capped lists; empty ones if nothing can be read.
 */
export function readReplyTail(raw: string): { memoria: string[]; seguiti: string[]; titolo?: string } {
  const start = raw.indexOf('{')
  const end = raw.lastIndexOf('}')
  if (start < 0 || end <= start) return { memoria: [], seguiti: [] }
  try {
    const data = JSON.parse(raw.slice(start, end + 1)) as { memoria?: unknown; seguiti?: unknown; titolo?: unknown }
    const title = cleanTitle(data.titolo)
    return {
      memoria: entries(data.memoria, 2, 160),
      seguiti: entries(data.seguiti, 3, 120),
      ...(title ? { titolo: title } : {})
    }
  } catch {
    return { memoria: [], seguiti: [] }
  }
}

/** The title without the quotes and the final period models like to add. */
function cleanTitle(value: unknown): string {
  if (typeof value !== 'string') return ''
  return value
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/\.+$/, '')
    .replace(/^(?:"(.*)"|«(.*)»|“(.*)”)$/, '$1$2$3')
    .slice(0, 60)
    .trim()
}

/**
 * Cleans a list written by the model.
 *
 * @param value Anything.
 * @param max How many items to keep.
 * @param letters Maximum length of each one.
 */
function entries(value: unknown, max: number, letters: number): string[] {
  if (!Array.isArray(value)) return []
  return value
    .map((item) =>
      String(item || '')
        .replace(/\s+/g, ' ')
        .trim()
    )
    .filter(Boolean)
    .slice(0, max)
    .map((item) => item.slice(0, letters))
}
