import type { Testi } from '../../../../shared/lingue'

// Lines that reach the chat already written in Italian, from the app or from the computer.
const KNOWN = {
  'Scrivo…': 'writing',
  'Attendo il modello…': 'waiting',
  'Riassumo la chat…': 'summarising',
  'Non riesco a riassumere.': 'cannotSummarise',
  'Non riesco a leggere quel file.': 'cannotReadFile',
  'La richiesta è già scritta: premi invio.': 'requestWritten',
  'Nuova chat': 'newChat'
} as const

/**
 * Says a known line in the language of the screen. Any other line stays as it arrived.
 *
 * @param line what the app or the computer wrote
 * @param texts the words of the chat
 * @returns the line to show
 * @example computerLine('Scrivo…', TESTI.en.chat) // 'Writing…'
 */
export function computerLine(line: string, texts: Testi['chat']): string {
  return Object.hasOwn(KNOWN, line) ? texts[KNOWN[line as keyof typeof KNOWN]] : line
}
