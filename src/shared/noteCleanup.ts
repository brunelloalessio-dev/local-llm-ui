// Tidying the "things to remember" note: the model suggests, the program checks every suggestion.

/** One suggested change to the note. */
export type NoteChange = {
  /** Lines of the note that go away, as they are written now. */
  remove: string[]
  /** The line that takes their place, or empty when they simply go away. */
  write: string
}

/** Most changes asked of the model in one go. */
export const NOTE_CHANGES_MAX = 8
/** Longest line the model may write in place of others. */
const NOTE_LINE_MAX = 300

/**
 * The shape of the answer, given to Ollama as `format`. The checks in {@link parseNoteChanges} stay:
 * a schema says the numbers are integers, not that the lines exist.
 */
export const NOTE_CHANGES_SCHEMA = {
  type: 'array',
  maxItems: NOTE_CHANGES_MAX,
  items: {
    type: 'object',
    properties: { togli: { type: 'array', items: { type: 'integer' } }, scrivi: { type: 'string' } },
    required: ['togli', 'scrivi']
  }
}

/**
 * The lines of a note that count: trimmed, without the empty ones.
 *
 * @param note - the note as written
 * @returns its lines
 */
export function noteLines(note: string): string[] {
  return note
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
}

/**
 * Cuts the JSON out of the model's answer, which may come wrapped in text or a code fence.
 *
 * @param raw - what the model wrote
 * @returns the parsed value, or null
 */
function parseJson(raw: string): unknown {
  const start = raw.indexOf('[')
  const end = raw.lastIndexOf(']')
  if (start < 0 || end <= start) return null
  try {
    return JSON.parse(raw.slice(start, end + 1))
  } catch {
    return null
  }
}

/**
 * Turns the model's answer into changes the user can be shown. A line number that does not
 * exist, a line used twice, a missing replacement for a merge and a line that is too long all
 * make that change fall; the others stay.
 *
 * @param raw - the model's answer: a list of `{ "togli": [numbers], "scrivi": "line" }`
 * @param lines - the numbered lines the model was shown
 * @returns the valid changes, at most {@link NOTE_CHANGES_MAX}
 * @example parseNoteChanges('[{"togli":[1,2],"scrivi":"Abito a Torino"}]', ['Vivo a Torino', 'Abito a Torino'])
 */
export function parseNoteChanges(raw: string, lines: string[]): NoteChange[] {
  const data = parseJson(raw)
  if (!Array.isArray(data)) return []
  const used = new Set<number>()
  const changes: NoteChange[] = []
  for (const item of data) {
    if (changes.length === NOTE_CHANGES_MAX) break
    if (!item || typeof item !== 'object') continue
    const { togli, scrivi } = item as { togli?: unknown; scrivi?: unknown }
    if (!Array.isArray(togli) || togli.length === 0) continue
    const numbers = [...new Set(togli)]
    const valid = numbers.every((n) => Number.isInteger(n) && n >= 1 && n <= lines.length && !used.has(n as number))
    if (!valid) continue
    const write = typeof scrivi === 'string' ? scrivi.replace(/\s+/g, ' ').trim() : ''
    if (write.length > NOTE_LINE_MAX) continue
    // A merge with nothing written would only delete: the model must say what stays.
    if (numbers.length > 1 && !write) continue
    for (const n of numbers as number[]) used.add(n)
    changes.push({ remove: (numbers as number[]).sort((a, b) => a - b).map((n) => lines[n - 1]), write })
  }
  return changes
}

/**
 * Applies one accepted change to the note as it is now.
 *
 * @param note - the note, which may have been edited since the model looked at it
 * @param change - the change
 * @returns the new note, or null when one of the lines is no longer there
 */
export function applyNoteChange(note: string, change: NoteChange): string | null {
  const lines = noteLines(note)
  // Identical lines are separate lines: each one takes the next position not yet used.
  const positions: number[] = []
  for (const line of change.remove) {
    const position = lines.findIndex((item, index) => item === line && !positions.includes(index))
    if (position < 0) return null
    positions.push(position)
  }
  const first = Math.min(...positions)
  const result: string[] = []
  lines.forEach((line, index) => {
    if (index === first && change.write) result.push(change.write)
    if (!positions.includes(index)) result.push(line)
  })
  return result.join('\n')
}
