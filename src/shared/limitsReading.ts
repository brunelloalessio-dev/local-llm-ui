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
/** The review of a book: lines, cards and links of the map in a chapter, the longest of each, and the parts read. */
export const REVIEW_LINES = 10
export const REVIEW_CARDS = 5
export const REVIEW_LINKS_MAX = 12
export const REVIEW_TEXT_MAX = 260
export const REVIEW_NODE_MAX = 48
export const REVIEW_PARTS_MAX = 6
export const REVIEW_TIMEOUT_MS = 240_000
/** Chapters of a book, the longest title, and the shortest chapter worth a day, in characters. */
export const CHAPTERS_MAX = 200
export const CHAPTER_TITLE_MAX = 160
export const CHAPTER_CHARS_MIN = 400
/** Pages read of a PDF kept in a project: a book, not only a contract. */
export const PROJECT_PDF_PAGES_MAX = 600
/** A Word template filled from a sheet: fields, columns and rows, the longest field and the longest value. */
export const TEMPLATE_FIELDS_MAX = 100
export const TEMPLATE_COLUMNS_MAX = 100
export const TEMPLATE_ROWS_MAX = 1000
export const TEMPLATE_FIELD_LENGTH = 60
export const TEMPLATE_VALUE_MAX = 5000
