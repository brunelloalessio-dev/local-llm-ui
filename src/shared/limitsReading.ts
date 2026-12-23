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
/** Lines looked at in the sheet, empty ones included: one with a colour down to the bottom claims a million. */
export const TEMPLATE_LINES_MAX = 20_000
export const TEMPLATE_FIELD_LENGTH = 60
export const TEMPLATE_VALUE_MAX = 5000
/** Birthdays read from the Contacts of the Mac, and the longest name. ! The same in `native/contacts-helper.swift`. */
export const BIRTHDAYS_MAX = 2000
export const BIRTHDAY_NAME_MAX = 80
/** Longest life: a card with an older year is a mistake, and its age is not said. */
export const BIRTHDAY_AGE_MAX = 125
/** Tidying a folder: files listed, letters of each one shown to the model, files asked about together, longest name. */
export const TIDY_FILES_MAX = 300
export const TIDY_TEXT_MAX = 1200
export const TIDY_ASK_FILES = 5
export const TIDY_NAME_MAX = 90
export const TIDY_FOLDERS_MAX = 40
export const TIDY_TIMEOUT_MS = 180_000
/** Pages of a PDF read to understand what it is, and days after which an installer is old. */
export const TIDY_PDF_PAGES = 2
export const TIDY_INSTALLER_DAYS = 14
/** A file changed less than this long ago may still be arriving. */
export const TIDY_FRESH_MS = 60_000
/** Reading a change again: doubts kept for a file, letters of a doubt, and how much of a file is shown with its diff. */
export const DOUBTS_EACH = 4
export const DOUBT_TEXT_MAX = 300
export const DOUBT_FILE_MAX = 8000
export const DOUBT_DIFF_MAX = 14_000
export const DOUBT_TIMEOUT_MS = 180_000
/** Sound for whisper.cpp: samples a second, and longest time to open a recording before it is given up. */
export const WHISPER_RATE = 16_000
export const VOICE_DECODE_MS = 120_000
