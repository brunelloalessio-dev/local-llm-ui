/**
 * The marks the program puts in the text of a document, «[pagina 4]» for a PDF and «[capitolo 4]» for a book, and
 * the words that cite them. ! Written in Italian in every language: the model reads and copies them.
 */

/** One mark, wherever it is. The groups are its kind and its number. */
export const PART_MARK = /\[(pagina|capitolo) (\d{1,5})\]/

/** What a page of the diary begins with: its day, and the same in words. */
export const DAY_MARK = /^\[(\d{4}-\d{2}-\d{2})(?:, [^\]\n]{1,60})?\][ \t]*/

/** The mark a piece of text begins with. */
export const LEADING_MARK = /^\[(pagina|capitolo) (\d{1,5})\][ \t]*\n?/
