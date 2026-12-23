// Limits of what is done on a document while reading it: marks, listening, study. ! Import them from `limits.ts`.
/** Marks put on a PDF: how many in a file, lines of each one, and the longest note. */
export const PDF_MARKS_MAX = 500
export const PDF_MARK_LINES_MAX = 200
export const PDF_NOTE_MAX = 2000
/** PDFs picked in a browser whose file is kept at hand while the page is open. */
export const PICKED_PDFS_MAX = 8
/** Listening to a document: longest sentence said in one go, and how many documents a device remembers the place of. */
export const LISTEN_SENTENCE_MAX = 380
export const LISTEN_PLACES_MAX = 50
/** Letters a voice says in a second at normal speed: only to say how long is left. */
export const LISTEN_LETTERS_A_SECOND = 15
