// Notices when a coding answer says a file was changed and the log of that turn has no write.
// The words are recognised in Italian and English: the model answers in the language of the person.

/**
 * Verbs that mean a file was added, changed or removed. "I wrote" and "ho scritto" are left out:
 * an answer uses them for its own explanation, not only for a file.
 */
const VERB =
  'aggiunt[oaie]|modificat[oaie]|cambiat[oaie]|creat[oaie]|aggiornat[oaie]|inserit[oaie]|rimoss[oaie]|cancellat[oaie]|eliminat[oaie]|tolt[oaie]|applicat[oaie]|rinominat[oaie]|added|updated|changed|created|modified|removed|deleted|edited|renamed'

/** A denial of one of those verbs: "non ho aggiunto", "I didn't change", "I haven't updated". */
const NEGATED = new RegExp(
  `\\b(?:non\\s+(?:l['’]|li\\s+|le\\s+)?ho|i\\s+(?:did\\s+not|didn't|didn’t|have\\s+not|haven't|haven’t))\\s+(?:ancora\\s+|yet\\s+)?(?:${VERB})\\b`,
  'giu'
)

/** A claim that the change is already done: "ho aggiunto", "I added", "I've updated". */
const CLAIM = new RegExp(`\\b(?:ho|i(?:\\s+have|'ve|’ve)?)\\s+(?:${VERB})\\b`, 'iu')

/** File steps in the coding log. A command is not one: it may not have touched a file. */
const FILE_CHANGE = new Set(['write', 'edit', 'delete'])

/**
 * Whether the answer says it already changed a file. Text inside a code block is ignored, and a
 * denial does not count.
 *
 * @param text - the answer on screen
 * @returns true when it claims a finished change
 * @example claimsFileChange('Ho aggiunto src/a.ts') // true
 * @example claimsFileChange('Non ho aggiunto niente.') // false
 */
export function claimsFileChange(text: string): boolean {
  const prose = text.replace(/```[\s\S]*?```/g, ' ')
  return CLAIM.test(prose.replace(NEGATED, ' '))
}

/**
 * Whether this turn wrote, edited or deleted a file and the step succeeded.
 *
 * @param steps - the log entries added during the turn
 * @returns true when a file change landed
 * @example turnWroteFiles([{ kind: 'edit', ok: true }]) // true
 */
export function turnWroteFiles(steps: { kind: string; ok: boolean }[]): boolean {
  return steps.some((step) => step.ok && FILE_CHANGE.has(step.kind))
}

/**
 * The steps recorded after this turn began.
 *
 * The log keeps only the newest entries. A length saved at the start points past the end once
 * that cap is already full, so a write from this turn would look missing. The id of the last
 * step at the start stays until older steps fall off the front. When that id is gone, every
 * step still in the log was added during this turn.
 *
 * @param steps - the chat's coding log
 * @param anchorId - id of the last step when the turn started; empty when the log was empty
 * @returns the steps of this turn
 * @example stepsSince([{ id: 'a' }, { id: 'b' }], 'a') // [{ id: 'b' }]
 */
export function stepsSince<T extends { id: string }>(steps: T[], anchorId: string): T[] {
  if (!anchorId) return steps
  const at = steps.findIndex((step) => step.id === anchorId)
  return at < 0 ? steps : steps.slice(at + 1)
}
