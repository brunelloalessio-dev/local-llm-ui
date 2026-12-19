/**
 * Saved requests with blanks: a saved instruction or procedure that holds `{name}` asks for the values
 * in a small form before it is used. The values go only into the message the person sends: the system
 * prompt and the tool list stay as they are. Logic only, with no Electron and no DOM.
 */
import { PROMPT_FIELD_NAME_MAX, PROMPT_FIELD_VALUE_MAX, PROMPT_FIELDS_MAX } from './limits'
import { oneLine, trimmedText } from './validate'

/**
 * A blank: a letter first, then letters, digits, spaces, apostrophes or dashes, between braces.
 * ! Code and JSON (`{"a": 1}`, `{ x }`, `${total}`) do not match, so a saved snippet is not taken for a form.
 */
const BLANK = new RegExp(`(?<![{$])\\{(\\p{L}[\\p{L}\\p{N} '’_-]{0,${PROMPT_FIELD_NAME_MAX - 1}})\\}(?!\\})`, 'gu')

/**
 * The blanks of a text, each once, in the order they first appear.
 *
 * @param text - the text of a saved instruction or procedure
 * @returns at most `PROMPT_FIELDS_MAX` names
 * @example promptFields('Scrivi a {cliente} per la fattura di {mese}.') // ['cliente', 'mese']
 */
export function promptFields(text: string): string[] {
  const names: string[] = []
  for (const match of text.matchAll(BLANK)) {
    const name = match[1].trim()
    if (name && !names.includes(name)) names.push(name)
    if (names.length === PROMPT_FIELDS_MAX) break
  }
  return names
}

/**
 * The value typed in a field, cut and on one line when the field is short.
 *
 * @param value - what was typed
 * @returns the clean value
 */
export const fieldValue = (value: unknown): string => trimmedText(value, PROMPT_FIELD_VALUE_MAX)

/**
 * Whether every blank of the form has a value: only then the request can go.
 *
 * @param fields - the blanks
 * @param values - what was typed, by name
 * @returns true when nothing is empty
 */
export const fieldsComplete = (fields: string[], values: Record<string, string>): boolean =>
  fields.every((name) => fieldValue(values[name]).length > 0)

/**
 * The text of a saved instruction with its blanks filled. A blank without a value stays as it is.
 *
 * @param text - the saved text
 * @param values - what was typed, by name
 * @returns the message to send
 * @example fillFields('Ciao {nome}!', { nome: 'Anna' }) // 'Ciao Anna!'
 */
export function fillFields(text: string, values: Record<string, string>): string {
  return text.replace(BLANK, (whole, raw: string) => fieldValue(values[raw.trim()]) || whole)
}

/**
 * The message that goes with a procedure with blanks: one line per value, so the model reads them
 * next to the steps that name them.
 *
 * @param fields - the blanks, in order
 * @param values - what was typed, by name
 * @returns the lines, as `{name}: value`
 * @example fieldsMessage(['mese'], { mese: 'novembre' }) // '{mese}: novembre'
 */
export function fieldsMessage(fields: string[], values: Record<string, string>): string {
  return fields.map((name) => `{${name}}: ${oneLine(fieldValue(values[name]), PROMPT_FIELD_VALUE_MAX)}`).join('\n')
}
