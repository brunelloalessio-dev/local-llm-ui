/**
 * The one request suggested under an attached document, guessed from its name and its first words:
 * a receipt is added up, a contract is read for dates, minutes say what is left to do, a letter asks what to do.
 */
import { DOCUMENT_KIND_CHARS } from './limits'
import { isMeetingName } from './meetings'
import { recurringIn } from './recurring'
import { isSheetFile } from './sheetSum'
import { isVoiceNoteName } from './voiceNotes'

export type DocumentAction = 'sum' | 'dates' | 'minutes' | 'todo' | 'reply' | 'voice' | 'recurring' | 'quotes'

/** Checked in this order: a contract names sums too, and a letter may come with a bill. */
const SIGNS: [DocumentAction, RegExp][] = [
  // «Verbale» alone is a fine too.
  [
    'minutes',
    /\bverbale (?:di|della|dell['’]) ?(?:riunione|assemblea|incontro)|\b(?:meeting (?:minutes|notes)|minutes of)\b/i
  ],
  [
    'dates',
    /\b(contratto|polizza|abbonamento|locazione|disdetta|recesso|clausola|contract|policy|lease|subscription)\b/i
  ],
  ['sum', /\b(scontrino|ricevuta|documento commerciale|receipt)\b/i],
  [
    'todo',
    /\b(egregio|gentile|spettabile|cordiali saluti|distinti saluti|oggetto:|raccomandata|dear|sincerely|kind regards)/i
  ]
]

/**
 * What to suggest for a document.
 *
 * @param name the file's name
 * @param text what was read from it
 * @returns the request, or null when the document does not say what it is
 * @example documentActionOf('polizza casa.pdf', 'Contratto di assicurazione…') // 'dates'
 */
export function documentActionOf(name: string, text: string): DocumentAction | null {
  // A saved mail is there to be answered, whatever it is about.
  if (/\.eml$/i.test(name.trim())) return 'reply'
  if (isVoiceNoteName(name)) return 'voice'
  if (isMeetingName(name)) return 'minutes'
  // A bank statement is known by what is in it: at least two charges that come back.
  if (isSheetFile(name, text) && (recurringIn([{ name, text, cut: false }])?.rows.length ?? 0) >= 2) return 'recurring'
  // Underscores and dots glue the words of a file name together.
  const start = `${name.replace(/[_.-]+/g, ' ')}\n${text.slice(0, DOCUMENT_KIND_CHARS)}`
  return SIGNS.find(([, words]) => words.test(start))?.[0] ?? null
}
