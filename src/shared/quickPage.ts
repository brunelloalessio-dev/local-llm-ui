import { QUICK_CLIP_MAX } from './limits'
import { cutText } from './validate'

/**
 * What the three buttons of the /rapido page send. The model gets the instruction in Italian, as every
 * request of Fioca, and is asked to answer in the language of whoever wrote.
 */
export type QuickKind = 'ask' | 'summarize' | 'translate'

/** The line put before the text, by button. Empty for «Ask»: the text goes as it is. */
const QUICK_INSTRUCTION: Record<QuickKind, string> = {
  ask: '',
  summarize: 'Riassumi in poche righe il testo che segue. Rispondi nella lingua di chi scrive.\n\n',
  translate: 'Traduci il testo che segue in italiano; se è già in italiano, in inglese. Dai solo la traduzione.\n\n'
}

/**
 * The message sent for a button.
 *
 * @param kind which button was pressed
 * @param text what was typed or pasted, already trimmed
 * @returns the text for `chiedi`
 * @example quickMessage('summarize', 'Ciao a tutti…') // 'Riassumi in poche righe … \n\nCiao a tutti…'
 */
export function quickMessage(kind: QuickKind, text: string): string {
  return QUICK_INSTRUCTION[kind] + text
}

/**
 * The copied text the small window offers to work on.
 * ! A password manager marks what it copies as concealed: that is never read back.
 *
 * @param text what is on the clipboard
 * @param concealed whether it carries the «concealed» mark
 * @returns the text to offer, or empty for none
 * @example offeredCopy('  Gentile cliente… ', false) // 'Gentile cliente…'
 */
export function offeredCopy(text: string, concealed: boolean): string {
  return concealed ? '' : cutText(text.trim(), QUICK_CLIP_MAX)
}
