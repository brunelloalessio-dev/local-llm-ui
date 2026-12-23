/**
 * The blocks of an answer that Fioca draws from plain data: a chart, a contact, a recipe… Logic only.
 */
import { isObject } from './validate'

/** The words after the three backticks that Fioca knows how to draw. */
export const DRAWN_BLOCKS = [
  'grafico',
  'spese',
  'qr',
  'contatto',
  'mail',
  'ricetta',
  'diapositive',
  'lettera',
  'preventivi',
  'menu'
] as const

/** One of those blocks with its data on the same line as its name, on a line of its own, up to its closing. */
const CLOSED_UP = new RegExp('^```(' + DRAWN_BLOCKS.join('|') + ')[ \\t]+(\\{(?:(?!```)[^])*?\\})\\s*```[ \\t]*$', 'gm')

/** Any of those blocks, whole. */
const DRAWN = new RegExp('^```(?:' + DRAWN_BLOCKS.join('|') + '|mermaid)[ \\t]*\\n[^]*?\\n[ \\t]*```[ \\t]*$', 'gm')

/** A block called «json», whole. */
const JSON_BLOCK = /^```json[ \t]*\n([^]*?)\n[ \t]*```[ \t]*$/gm

/**
 * A «json» block written as the call of a tool, when the tool is one of the drawn blocks. ! The small models do it
 * (qwen2.5-coder with the expenses of a receipt, 22/12/2026), and the person saw only the JSON.
 *
 * @param block - the whole block
 * @param code - what is inside
 * @returns the block as it should have been written, or the same one
 */
function calledBlock(block: string, code: string): string {
  try {
    const { name, arguments: data, ...rest } = JSON.parse(code) as Record<string, unknown>
    const kind = DRAWN_BLOCKS.find((known) => known === name)
    return kind && isObject(data) && !Object.keys(rest).length
      ? `\`\`\`${kind}\n${JSON.stringify(data)}\n\`\`\``
      : block
  } catch {
    return block
  }
}

/**
 * Puts right the blocks a model wrote its own way: closed up on one line (gemma4, 22/12/2026), which Markdown takes
 * for a piece of code inside a sentence, or as the call of a tool. The card would not be drawn.
 *
 * @param text - the answer
 * @returns the same answer, with name, data and closing each on its own line
 */
export const openBlocks = (text: string): string =>
  text.replace(CLOSED_UP, '```$1\n$2\n```').replace(JSON_BLOCK, calledBlock)

/**
 * An answer without the blocks Fioca draws, whose data on paper would be only code: each card has its own «Print».
 *
 * @param text - the answer
 * @returns the words around them
 */
export const withoutDrawn = (text: string): string =>
  openBlocks(text)
    .replace(DRAWN, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim()

/** The fields of the blocks known by them, and those without which it is something else. */
const FIELDS: { kind: string; needed: string[]; all: string[] }[] = [
  { kind: 'mail', needed: ['a', 'testo'], all: ['a', 'oggetto', 'testo'] },
  { kind: 'ricetta', needed: ['ingredienti'], all: ['titolo', 'persone', 'ingredienti', 'passi'] },
  { kind: 'diapositive', needed: ['diapositive'], all: ['titolo', 'diapositive'] },
  {
    kind: 'lettera',
    needed: ['destinatario', 'testo'],
    all: ['mittente', 'destinatario', 'luogo', 'data', 'oggetto', 'testo', 'chiusura']
  },
  { kind: 'menu', needed: ['giorni'], all: ['titolo', 'persone', 'giorni'] },
  { kind: 'preventivi', needed: ['ditte', 'voci'], all: ['titolo', 'ditte', 'voci'] },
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

/** A part fenced with more than three backticks: what is inside is an example, not a card. */
const QUOTED = /^(`{4,})[^]*?^\1[ \t]*$/gm

/** Any block with a name, whole. */
const BLOCK = /^```([a-z]+)[ \t]*\n([^]*?)\n[ \t]*```[ \t]*$/gm

/**
 * The named blocks of an answer, without those quoted as an example.
 *
 * @param content - the answer, already through `openBlocks`
 * @returns each block as written, what it is and what it holds
 */
export function wholeBlocks(content: string): { block: string; kind: string; code: string }[] {
  const quoted = [...content.matchAll(QUOTED)].map(({ index, 0: part }) => [index, index + part.length])
  return [...content.matchAll(BLOCK)]
    .filter(({ index }) => !quoted.some(([from, to]) => index > from && index < to))
    .map(({ 0: block, 1: lang, 2: code }) => ({ block, kind: blockKind(lang, code) ?? '', code }))
}
