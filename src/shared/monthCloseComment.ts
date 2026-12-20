import { unfoundFigures } from './answerCheck'

/**
 * Keeps the model's comment under the month-end table only if it adds no figure of its own. The table
 * is built from the documents, so an amount or a date the comment brings that the table lacks is invented.
 *
 * @param comment - what the model wrote under the table
 * @param table - the table already shown
 * @returns the trimmed comment, or an empty text when it holds a new amount or date
 * @example safeComment('Controlla la polizza del 5/1', '| Polizza | 5/1 | 480 € |') // 'Controlla la polizza del 5/1'
 */
export function safeComment(comment: string, table: string): string {
  const text = comment.trim()
  return text && unfoundFigures(text, [table]).length === 0 ? text : ''
}
