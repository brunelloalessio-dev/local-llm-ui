// Limits of what is read from papers, tables and meetings, and of the morning sheet. ! Import them from `limits.ts`.
/** Bills of light or gas shown side by side: the latest of each, two years of one every month. */
export const BILLS_MAX = 24
/** Longest name of the firm on a bill. */
export const BILL_FIRM_MAX = 60
/** The warranty of something bought: longest name, longest text kept of its receipt, longest length in months. */
export const WARRANTY_NAME_MAX = 80
export const WARRANTY_TEXT_MAX = 6000
export const WARRANTY_MONTHS_MAX = 120
/** Marks of time kept with the words of a meeting: one a sentence, ninety minutes at most. */
export const SPOKEN_TIMES_MAX = 5000
/** The least a whole number must be, in cents, to count as a price when two lines of a quote are added. */
export const QUOTE_JOINED_MIN = 5000
/** A document being translated: characters and paragraphs of one request, and characters of the whole document. */
export const TRANSLATE_PART_CHARS = 2800
export const TRANSLATE_PART_ITEMS = 24
export const TRANSLATE_CHARS_MAX = 600_000
/** Days a translation left halfway waits to be taken up again. */
export const TRANSLATE_KEEP_DAYS = 14
/** The longest data of a broken card asked again; and how long that second request may take. */
export const CARD_REPAIR_CHARS = 20_000
export const CARD_REPAIR_TIMEOUT_MS = 90_000
/** How many days the sound of a voice note is kept, when the person asked for it. */
export const VOICE_KEEP_DAYS = 30
/** The largest file a card can be dragged out as. */
export const DRAG_OUT_BYTES_MAX = 25_000_000
/** A paper photographed: longest name or sender, longest line of what it says, longest text kept, and time to read it. */
export const PAPER_NAME_MAX = 80
export const PAPER_SAYS_MAX = 400
export const PAPER_TEXT_MAX = 6000
export const PAPER_TIMEOUT_MS = 90_000
/** A table copied from a photo: longest name, and time to write all its cells. */
export const TABLE_NAME_MAX = 80
export const TABLE_TIMEOUT_MS = 240_000
/** Rows of it shown on its card. */
export const TABLE_VIEW_ROWS = 8
/** Lines read on one photo of a paper: a page full of small print has fewer. */
export const PAPER_LINES_MAX = 600
/** QR codes read on the photos of a paper (a notice with instalments has one each), and the longest one kept. */
export const PHOTO_CODES_MAX = 40
export const PHOTO_CODE_CHARS_MAX = 300
/** What a meeting left to do: things of each kind, longest one, longest quote, name or day of one, summary of a part, time to read it. */
export const MINUTES_EACH = 20
export const MINUTES_WHAT_MAX = 160
export const MINUTES_QUOTE_MAX = 400
export const MINUTES_WHO_MAX = 60
export const MINUTES_SUMMARY_MAX = 1500
export const MINUTES_TIMEOUT_MS = 240_000
/** A contract that is checked: rows of each kind, longest line and quote of one, and time to read a part of it. */
export const CONTRACT_ROWS_EACH = 4
export const CONTRACT_SAYS_MAX = 240
export const CONTRACT_QUOTE_MAX = 400
export const CONTRACT_TIMEOUT_MS = 180_000
/** The fewest copied words that prove something is in a document: two are anywhere. */
export const QUOTE_WORDS_MIN = 3
/** The dossier of a project: facts of each kind kept of a document, longest one, parts read of a long one, time for each. */
export const FACTS_EACH = 12
export const FACT_TEXT_MAX = 100
export const DOSSIER_PARTS_MAX = 4
export const DOSSIER_TIMEOUT_MS = 180_000
export const DOSSIER_CHATS_MAX = 8
/** A page of the diary, in characters, and how long one may speak. */
export const DIARY_PAGE_MAX = 12_000
export const DIARY_SECONDS = 120
/** How long the last words may still arrive after one says «I am done»: a little more than the helper may take. */
export const DIARY_EARS_END_MS = 3_500
/** How long the model may take to put a told page in order: the first time it also loads. */
export const DIARY_TIDY_TIMEOUT_MS = 180_000
/** The row of months of a dossier: how many, how many of them already gone, and what counts as coming soon. */
export const TIMELINE_MONTHS = 12
export const TIMELINE_MONTHS_BEFORE = 3
export const TIMELINE_SOON_DAYS = 30
/** The morning sheet: days a deadline may be away, days a new bill is news, news shown, and the length of the model's two lines. */
export const MORNING_DEADLINE_DAYS = 14
export const MORNING_BILL_DAYS = 7
/** The newspapers of the morning sheet: how many, how many titles of each, and how big a file may be. */
export const NEWS_FEEDS_MAX = 6
export const NEWS_FEED_URL_MAX = 500
export const NEWS_FEED_BYTES_MAX = 3_000_000
export const NEWS_FEED_TIMEOUT_MS = 12_000
export const NEWS_TITLE_MAX = 160
/** Three titles of each newspaper when they are one or two, two when they are more. */
export const newsOfEach = (feeds: number): number => (feeds <= 2 ? 3 : 2)
export const MORNING_LINES_MAX = 400
export const MORNING_TIMEOUT_MS = 120_000
/** An exercise photographed: longest text, longest hint or result, and most hints. */
export const EXERCISE_TEXT_MAX = 1200
/** Fewest characters of an exercise written in a message. */
export const EXERCISE_WRITTEN_MIN = 5
export const EXERCISE_LINE_MAX = 300
export const EXERCISE_HINTS_MAX = 5
/** The photo of a fridge: recipes given back, and things seen in it. */
export const FRIDGE_RECIPES_MAX = 3
export const FRIDGE_SEEN_MAX = 40
/** A menu or a sign: lines translated, and the longest one. */
export const SIGN_LINES_MAX = 80
export const SIGN_LINE_MAX = 240
