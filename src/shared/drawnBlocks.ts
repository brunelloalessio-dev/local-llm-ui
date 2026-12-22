/**
 * The blocks of an answer that Fioca draws from plain data: a chart, a contact, a recipe… Logic only.
 */
import { isObject } from './validate'

/** The words after the three backticks that Fioca knows how to draw. */
export const DRAWN_BLOCKS = ['grafico', 'spese', 'qr', 'contatto', 'mail', 'ricetta', 'diapositive'] as const

/** One of those blocks with its data on the same line as its name, on a line of its own, up to its closing. */
const CLOSED_UP = new RegExp('^```(' + DRAWN_BLOCKS.join('|') + ')[ \\t]+(\\{(?:(?!```)[^])*?\\})\\s*```[ \\t]*$', 'gm')

/**
 * Opens the blocks a model closed up on one line. ! gemma4 writes them this way (seen on 22/12/2026), and Markdown
 * takes them for a piece of code inside a sentence: the card would not be drawn.
 *
 * @param text - the answer
 * @returns the same answer, with name, data and closing each on its own line
 */
export const openBlocks = (text: string): string => text.replace(CLOSED_UP, '```$1\n$2\n```')

/** The fields of the blocks known by them, and those without which it is something else. */
const FIELDS: { kind: string; needed: string[]; all: string[] }[] = [
  { kind: 'mail', needed: ['a', 'testo'], all: ['a', 'oggetto', 'testo'] },
  { kind: 'ricetta', needed: ['ingredienti'], all: ['titolo', 'persone', 'ingredienti', 'passi'] },
  { kind: 'diapositive', needed: ['diapositive'], all: ['titolo', 'diapositive'] },
  ...['telefono', 'email'].map((reach) => ({
    kind: 'contatto',
    needed: ['nome', reach],
    all: ['nome', 'azienda', 'ruolo', 'telefono', 'email', 'indirizzo', 'sito']
  }))
]

/**
 * What a block is. ! gemma4 often calls «json» a contact or a mail (seen on 22/12/2026): with exactly their fields it
 * is one, with any other it is data somebody asked for.
 *
 * @param lang - the word after the three backticks
 * @param code - what is in the block
 * @returns the kind to draw, or the same word
 */
export function blockKind(lang: string | undefined, code: string): string | undefined {
  if (lang !== 'json') return lang
  let data: unknown
  try {
    data = JSON.parse(code)
  } catch {
    return lang
  }
  if (!isObject(data)) return lang
  const names = Object.keys(data)
  const known = FIELDS.find(
    ({ needed, all }) => needed.every((name) => names.includes(name)) && names.every((name) => all.includes(name))
  )
  return known?.kind ?? lang
}
