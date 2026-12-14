import { isObject } from './validate'

/**
 * The shape of the answer, given to Ollama as `format`: the model can then only write this JSON.
 * The checks in {@link readReplyTail} stay, for servers that ignore it.
 */
export const REPLY_TAIL_SCHEMA = {
  type: 'object',
  properties: {
    memoria: {
      type: 'array',
      maxItems: 2,
      items: {
        type: 'object',
        properties: { frase: { type: 'string' }, fonte: { type: 'string' } },
        required: ['frase', 'fonte']
      }
    },
    seguiti: { type: 'array', maxItems: 3, items: { type: 'string' } },
    titolo: { type: 'string' }
  },
  required: ['memoria', 'seguiti', 'titolo']
}

/**
 * Reads the JSON the model writes after an answer: facts to remember, follow-up
 * questions and the chat title.
 *
 * @param raw Model output, which may have text around the JSON.
 * @param message What the user wrote: a memory line is kept only if its quote is in here.
 * @returns Trimmed and capped lists; empty ones if nothing can be read.
 */
export function readReplyTail(raw: string, message: string): { memoria: string[]; seguiti: string[]; titolo?: string } {
  const start = raw.indexOf('{')
  const end = raw.lastIndexOf('}')
  if (start < 0 || end <= start) return { memoria: [], seguiti: [] }
  try {
    const data = JSON.parse(raw.slice(start, end + 1)) as { memoria?: unknown; seguiti?: unknown; titolo?: unknown }
    const title = cleanTitle(data.titolo)
    return {
      memoria: quotedFacts(data.memoria, message),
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

/** Shortest quote that counts as proof: below this, any common word would match. */
const MIN_QUOTE = 8

/** Lower case, single spaces: so the quote matches even if the model changed spacing. */
const flat = (text: string): string => text.replace(/\s+/g, ' ').trim().toLowerCase()

/**
 * Keeps the memory lines the user really said. Each item must be `{frase, fonte}` where
 * `fonte` is a quote that appears in the user's own message; anything else (plain strings,
 * facts taken from the answer, invented quotes) is dropped.
 *
 * @param value Anything.
 * @param message What the user wrote.
 * @returns At most two lines of 160 letters.
 */
function quotedFacts(value: unknown, message: string): string[] {
  if (!Array.isArray(value)) return []
  const said = flat(message)
  const kept = value.filter((item): item is Record<string, unknown> => {
    if (!isObject(item)) return false
    const quote = flat(String(item.fonte ?? ''))
    return quote.length >= MIN_QUOTE && said.includes(quote)
  })
  return entries(
    kept.map((item) => item.frase),
    2,
    160
  )
}
