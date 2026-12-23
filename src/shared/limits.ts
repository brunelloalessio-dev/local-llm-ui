/**
 * Every numeric limit of Fioca in one place: how many things, how long a text may be.
 * A limit lives only here; a file that needs one imports it instead of defining its own.
 */

/** How many documents a single message can carry. */
export const MAX_ATTACHMENTS = 4
/** How many photos a single message can carry. */
export const MAX_PHOTOS = 4
/** «Photograph a window»: most windows shown, the size of their small pictures, and the longest side of the photo. */
export const WINDOWS_LISTED_MAX = 24
export const WINDOW_THUMBNAIL = { width: 320, height: 200 }
/** Larger than an ordinary photo: the names of the buttons must stay readable. */
export const WINDOW_PHOTO_SIDE = 1600
/**
 * Paths written in one message that are opened after permission.
 * Room for the documents and for one photo.
 */
export const PATHS_AT_ONCE = MAX_ATTACHMENTS + 1
/** How many projects can be created. */
export const MAX_PROJECTS = 19
/** How many automations can exist. */
export const MAX_AUTOMATIONS = 20
/** The longest pause of the automations, in milliseconds from now: a year. */
export const AUTOMATION_PAUSE_MAX_MS = 365 * 24 * 3600_000
/** How many saved prompts are kept at most. */
export const MAX_PROMPTS = 100
/** Longest address, title and search text kept when an old web reading is shortened. */
export const OLD_READING_URL_MAX = 2000
export const OLD_READING_TITLE_MAX = 300
export const OLD_READING_QUERY_MAX = 500
/** How many errors the log keeps. */
export const ERROR_LOG_MAX = 50

/** How many days a deleted chat stays in the bin, and how many the bin holds. */
export const TRASH_DAYS = 7
export const TRASH_MAX = 30

/** Days the usage summary looks back. */
export const USAGE_DAYS = 30

/** Days the usage log is kept: more than what is shown, so that a longer view can come later. */
export const USAGE_KEEP_DAYS = 90

/** Most answers kept in the usage log. */
export const USAGE_LOG_MAX = 5000

/** Answers a model needs in each of the two weeks before its times are compared. */
export const USAGE_WEEK_MIN = 3

/** Biggest file read from the computer or from a drop, in bytes. */
export const FILE_MAX = 20 * 1024 * 1024
/** Longest time an old `.doc` or `.xls` may take to read, before its thread is thrown away. */
export const OLD_OFFICE_TIMEOUT_MS = 20_000
/** Memory the thread reading an old `.doc` or `.xls` may use, in megabytes: a file made on purpose stops there. */
export const OLD_OFFICE_MEMORY_MB = 512
/** Cells an old `.xls` may fill from its merged areas, in all: beyond them the sheet is read as it is. */
export const OLD_OFFICE_MERGED_CELLS_MAX = 200_000
/** Longest path of a folder an automation watches. */
export const FOLDER_PATH_MAX = 1000
/** Names shown for one folder. Hidden files are not listed. */
export const FOLDER_NAMES_MAX = 300
/** Files of one folder whose text is read. Folders inside stay names. */
export const FOLDER_FILES_MAX = 20
/**
 * Characters of file text taken from one folder.
 * Beyond this the other files stay names. What was included is read in parts when it does not fit the context.
 */
export const FOLDER_CHARS_MAX = 150_000
/** Pages read from one PDF. The rest is left out, with a line that says so. */
export const PDF_PAGES_MAX = 120

/** Most pages of a scanned PDF read with the Mac's text recognition (a page takes about a second). */
export const OCR_PAGES_MAX = 30

/** Pages sent to the recognition program in one go, and the longest picture accepted (as a data URL). */
export const OCR_BATCH = 6
export const OCR_IMAGE_MAX = 4_000_000

/** A model name: with some servers it is the whole path of a file. */
export const MODEL_NAME_MAX = 1000
/** Longest name of a project or an automation. */
export const NAME_MAX = 40
/** Longest note of a project. */
export const NOTE_MAX = 20000
/** Longest instructions of a project. */
export const INSTRUCTIONS_MAX = 8000
/** Longest list of sources of a project. */
export const SOURCES_MAX = 2000
/** Longest request of an automation. */
export const AUTOMATION_PROMPT_MAX = 4000

/** Longest summary a continued chat keeps to show at its top. */
export const CONTINUATION_SUMMARY_MAX = 8000

/** Longest an automation may keep the model busy, in milliseconds: a long folder of audio must not hold it all day. */
export const AUTOMATION_RUN_MAX_MS = 45 * 60_000

/** How long before an automation its model is loaded, in milliseconds: the check runs once a minute. */
export const AUTOMATION_WARM_AHEAD_MS = 2 * 60_000
/** How many minutes before a Calendar event an automation can start. */
export const EVENT_LEAD_MINUTES = [5, 15, 30] as const
/** How many events an automation remembers having prepared a card for. */
export const EVENTS_DONE_MAX = 40
/** Longest wait for a model loaded while a message is written: a big one takes a minute or two. */
export const MODEL_WARM_TIMEOUT_MS = 3 * 60_000

/** Most attempts an automation remembers in its history. */
export const AUTOMATION_LOG_MAX = 30
/** Missed runs written down at once: after a long holiday the history is not made of them alone. */
export const AUTOMATION_MISSED_MAX = 5

/** Most characters of the notes an automation keeps from one run to the next. */
export const AUTOMATION_NOTES_MAX = 2000
/** Longest name of a saved prompt. */
export const PROMPT_NAME_MAX = 80
/** Longest text of a saved prompt. */
export const PROMPT_TEXT_MAX = 8000
/** Longest one-line description of a procedure, as the «/» menu shows it. */
export const PROCEDURE_DESCRIPTION_MAX = 160
/** Most procedures the model is told about, to choose one by itself: the list sits in its tools. */
export const PROCEDURES_OFFERED_MAX = 20
/**
 * Characters a shortcut may send in one question.
 * Longer is refused, so the command can say so instead of asking about a cut passage.
 */
export const ASK_TEXT_MAX = 20_000
/** Under this many characters a dictated piece is not worth tidying. */
export const DICTATION_TIDY_MIN = 12

// Against absurd backup files, not against real use: a backup made by Fioca must come back whole.
/** Most chats read from a backup. */
export const BACKUP_CHATS_MAX = 5000
/** Most messages per chat read from a backup. */
export const BACKUP_MESSAGES_MAX = 10_000
/** Most model turns per chat read from a backup. */
export const BACKUP_TURNS_MAX = 40_000

/** Days the old texts of applied changes (files, Coding) are kept for «Undo». */
export const CHANGE_BACKUP_DAYS = 30

/** Most characters of the previous answer taken along when it is rewritten (shorter, simpler, translated). */
export const REWRITE_PREVIOUS_MAX = 60_000
/** Most characters of the previous automation answer shown to the model for the comparison. */
export const PREVIOUS_RUN_MAX = 20_000

/** Days between two automatic copies of the chats. */
export const AUTO_COPY_DAYS = 7
/** How many automatic copies stay in the chosen folder; the older ones are removed. */
export const AUTO_COPY_KEPT = 4
/** Longest folder path accepted for the automatic copy. */
export const AUTO_COPY_FOLDER_MAX = 4096

/** Most days apart the model can ask the Calendar for in one reading. */
export const CALENDAR_MAX_DAYS = 60
/** Most events one reading of the Calendar hands to the model (the helper stops at the same number). */
export const CALENDAR_MAX_EVENTS = 60
/** Most appointments named on an event card as overlapping it. */
export const EVENT_OVERLAPS_MAX = 3
/** How long one tick of an event card can be in a request: its place, repetition and moment. */
export const EVENT_PICK_TEXT_MAX = 60
/** Most events, or reminders, one answer can propose on its card: «dentist and gym» fits, a whole agenda does not. */
export const EVENTS_PER_CARD_MAX = 5
/** Lines of «Today» shown before «and N more». */
export const TODAY_LINES_SHOWN = 5
/** Most lines of an e-invoice written out, and how deep a signed envelope is read. */
export const INVOICE_LINES_MAX = 200
export const P7M_DEPTH_MAX = 40
/** How much of an attached document is read to guess what it is. */
export const DOCUMENT_KIND_CHARS = 2000
/** Most characters of copied text the small window offers to summarise or translate. */
export const QUICK_CLIP_MAX = 20_000
/** Most column names of one sheet listed to the model when it asks for a column that is not there. */
export const SHEET_HEADERS_MAX = 30
/** Longest column name, and words to filter rows by, the model may give for a sum. */
export const SHEET_COLUMN_MAX = 100
/** Most calendars, or reminder lists, offered on an event card. */
export const CALENDAR_CHOICES_MAX = 60
/** Longest id of a calendar of the Mac. */
export const CALENDAR_ID_MAX = 200
/** Longest title of an overlapping appointment, or of a calendar, kept on the card. */
export const EVENT_OVERLAP_TITLE_MAX = 80
/** First hour of a day counted when looking for free time. Earlier stays out. */
export const CALENDAR_FREE_FROM = 8
/** Free time stops at this hour: 20 means until 20:00. */
export const CALENDAR_FREE_UNTIL = 20
/** A gap shorter than this, in minutes, is not reported as free time. */
export const CALENDAR_FREE_MIN_MINUTES = 30
/** Longest private calendar address. */
export const CALENDAR_URL_MAX = 2000
/** Longest text of the extra request headers for an OpenAI server. */
export const EXTRA_HEADERS_MAX = 2000
/** Longest SearXNG server address. */
export const SEARXNG_URL_MAX = 2000

/** Longest Telegram bot token kept (real ones are about 46 characters). */
export const TELEGRAM_TOKEN_MAX = 200
/** Longest list of Telegram ids kept, as text. */
export const TELEGRAM_USERS_MAX = 400
/** Telegram refuses a message longer than this many characters. */
export const TELEGRAM_MESSAGE_MAX = 4096
/** Most bytes read from a private calendar address. */
export const CALENDAR_FEED_MAX_BYTES = 2_000_000
/** How long a reading of a private calendar address may take, in milliseconds. */
export const CALENDAR_FEED_TIMEOUT_MS = 20_000
/** Most reminders one reading of the Reminders app hands to the model (the helper stops at the same number). */
export const REMINDERS_MAX_ITEMS = 60
/** Longest title, place and notes of an event the model proposes for the Calendar (the helper clips at the same numbers). */
export const EVENT_TITLE_MAX = 160
export const EVENT_NOTES_MAX = 1000
/** Timers in a chat: the shortest and longest wait in minutes, the length of the text, and how many may run at once. */
export const TIMER_MIN_MINUTES = 1
export const TIMER_MAX_MINUTES = 7 * 1440
export const TIMER_TEXT_MAX = 200
export const TIMER_MAX_RUNNING = 10
/** Code the model proposes to run: longest script, longest wait, and the output kept (card and model's context). */
export const CODE_MAX_CHARS = 8000
export const CODE_TIMEOUT_MS = 15_000
export const CODE_OUTPUT_MAX = 4000
/** A meeting recorded from the microphone: the longest one in minutes, and the sample rate it is kept at (enough for speech). */
export const MEETING_MAX_MINUTES = 90
export const MEETING_SAMPLE_RATE = 16_000
/** How many meetings the list shows, and how much of each text. */
export const MEETINGS_LIST_MAX = 40
export const MEETING_PREVIEW = 240
/** Changes the model proposes to files: files and edits per proposal, and the longest text to find or to put in. */
export const PATCH_FILES_MAX = 5
export const PATCH_EDITS_MAX = 10
export const PATCH_TEXT_MAX = 6000
/** Files and folders the window allowed in this run, remembered so that a proposal can name them. */
export const GRANTED_PATHS_MAX = 200
/** A text the model revises: the longest original or revised version, and the most cells the word comparison may fill. */
export const REVISION_CHARS_MAX = 30_000
export const REVISION_DIFF_CELLS_MAX = 4_000_000
/** The model's proposals for the memory note: longest line, and most lines added, changed or removed at once. */
export const MEMORY_LINE_MAX = 200
export const MEMORY_CHANGES_MAX = 6
/** Most past chats the memory search gives back to the model. */
export const MEMORY_SEARCH_RESULTS = 5
/** Most pieces of the same chat, from before its summary, the memory search gives back. */
export const EARLIER_PIECES_MAX = 4
/** Characters of each piece of a past chat the memory search gives back. */
export const MEMORY_EXCERPT_CHARS = 300
/** Documents kept in one project, and the longest text of each (about 150 pages). */
export const PROJECT_DOCUMENTS_MAX = 30
export const PROJECT_DOCUMENT_CHARS = 1_000_000
/** Characters of each piece a project document is searched in, and how many pieces one search gives back. */
export const DOCUMENT_PIECE_CHARS = 1500
export const DOCUMENT_SEARCH_RESULTS = 5
/** The quick jump looks inside the documents from this many letters, and shows this many documents. */
export const PALETTE_QUERY_MIN = 3
export const PALETTE_DOCUMENT_HITS = 6
/** How deep a folder added to the project documents is read, and how many entries are looked at in all. */
export const PROJECT_FOLDER_DEPTH_MAX = 6
export const PROJECT_FOLDER_SCAN_MAX = 5000
/** Longest side, in pixels, of a photo of a sheet sent to be read: small print needs more than a photo for the model. */
export const PAPER_PHOTO_SIDE = 2200
/** Characters of the first line that names a photographed sheet. */
export const PAPER_NAME_CHARS = 50
/** Longest name of a project document. */
export const DOCUMENT_NAME_MAX = 200
/** Rows of a month-end table, and the longest label of one row. */
export const MONTH_CLOSE_ROWS_MAX = 30
export const MONTH_CLOSE_LABEL_MAX = 80
/** Characters of what a page is read for, so a long page gives the parts that talk about it. */
export const PAGE_FOCUS_MAX = 300
/** Errors in a row, with the same model, after which the chat suggests a change. */
export const FAILURES_IN_A_ROW = 2
/** How much of each attached document stands for the chat in the search by meaning. */
export const SEMANTIC_DOC_CHARS = 600
/** Search by meaning: characters of a chat that stand for it, how many results, and the lowest similarity that counts. */
export const SEMANTIC_CHAT_CHARS = 4000
export const SEMANTIC_RESULTS = 8
export const SEMANTIC_MIN_SCORE = 0.35
/** Texts sent to the model server in one request when the chats are indexed. */
export const SEMANTIC_BATCH = 8
/** Largest search the window may send. */
export const SEMANTIC_QUERY_MAX = 300
/**
 * Share of the computer's memory the models may fill together when the search in past chats also looks
 * by meaning during a reply: above it, loading the small model could push the chat model out.
 */
export const MEANING_MEMORY_SHARE = 0.7
/**
 * How long after Fioca opens before the search-by-meaning index is prepared, so startup stays quiet.
 * Then how often it is brought up to date, and only while nothing is being written.
 */
export const SEMANTIC_IDLE_DELAY_MS = 3 * 60_000
export const SEMANTIC_IDLE_EVERY_MS = 15 * 60_000
/** Largest audio file the window may send to be transcribed. */
export const AUDIO_MAX = 200 * 1024 * 1024
/** Largest voice note another device may send: hours of WhatsApp, or about eight minutes of plain sound. */
export const VOICE_NOTE_MAX = 16 * 1024 * 1024
/** Largest recording the page itself turns into plain sound, when the computer cannot open it. */
export const VOICE_DECODE_MAX = 30 * 1024 * 1024
/** Most recordings read together into one attachment. */
export const VOICE_NOTES_MAX = 30
/** Sound of the voice notes of other devices kept in memory until their message arrives, in bytes. */
export const VOICE_HELD_BYTES_MAX = 64 * 1024 * 1024
/** Audio files transcribed in one pass over a folder; the others wait for the next pass. */
export const FOLDER_AUDIO_MAX = 5
/** Time spent transcribing in one pass over a folder, in milliseconds. */
export const FOLDER_AUDIO_MS_MAX = 10 * 60 * 1000
/** Longest text one dictation sends back to the window. */
export const VOICE_TEXT_MAX = 20000
/** Longest text of a recording: 90 minutes of speech are about 80,000 characters. ! A dictation is much shorter. */
export const AUDIO_TEXT_MAX = 150_000
/** A task handed to a helper (`delega`): longest brief, longest summary back, rounds and pages the helper may use. */
export const DELEGATE_TASK_MAX = 800
export const DELEGATE_ANSWER_MAX = 4000
export const DELEGATE_MAX_ROUNDS = 6
export const DELEGATE_MAX_PAGES = 4
/** Longest event the model can propose, in minutes: a day. */
export const EVENT_MAX_MINUTES = 1440
/** Lines a note needs before Fioca offers to tidy it. The message in the languages says this number. */
export const NOTE_TIDY_MIN_LINES = 3
/** Days between two offers to tidy the base note. */
export const NOTE_TIDY_DAYS = 30
/**
 * Characters of a chat printed to PDF.
 * Past this the file stops, with a line that says so: printing an endless chat would freeze the window.
 * The Markdown export stays whole.
 */
export const EXPORT_PDF_MAX = 500_000

/** Most external programs (MCP) that can be added. */
export const MCP_SERVERS_MAX = 5
/** Most functions of external programs switched on together: local models get confused with many. */
export const MCP_TOOLS_MAX = 12
/** Longest name of a program and longest command line. */
export const MCP_NAME_MAX = 40
export const MCP_COMMAND_MAX = 2000
/** The most bytes a configuration file of Claude Desktop or Cursor may have to be read. */
export const MCP_CONFIG_FILE_MAX = 1_000_000
/** Longest description of a function handed to the model, and longest parameter schema (as JSON). */
export const MCP_DESCRIPTION_MAX = 500
export const MCP_SCHEMA_MAX = 4000
/** Longest preview of the arguments on the confirmation card. */
export const MCP_DETAIL_MAX = 600
/** Minutes a call waits for the user's yes before it counts as no. */
export const MCP_ASK_MINUTES = 10
/** Seconds a program has to start (`npx` may download it first) and to answer one call. */
export const MCP_START_SECONDS = 60
export const MCP_CALL_SECONDS = 120
/** Seconds a reply waits for a program still starting before going on without it. */
export const MCP_OFFER_SECONDS = 8

/** Steps of the plan above an answer, and how long each one can be. */
export const PLAN_STEPS_MAX = 8
export const PLAN_STEP_MAX = 120

/** An answer written from the window that takes at least this long, in seconds, is announced when the window is behind. */
export const LONG_REPLY_SECONDS = 20
/** How often an answer being written is saved, so that a crash or a closed Fioca keeps what was written. */
export const REPLY_SAVE_EVERY_MS = 15_000

/** Longest id of a saved procedure, as kept on a project or an automation. */
export const PROCEDURE_ID_MAX = 80

// The Coding mode.
/** Files listed by one look at the tree. */
export const CODING_TREE_MAX = 400
/** Characters of a file read at once: a longer file is read in parts, by line. */
export const CODING_READ_MAX = 60_000
/** Lines found by one search in the code. */
export const CODING_SEARCH_MAX = 80
/** Characters of a command's output kept for the model and the screen. */
export const CODING_OUTPUT_MAX = 20_000
/** How long a command may run before it is stopped, in milliseconds. */
export const CODING_COMMAND_MS = 180_000
/** Characters of a file written in one step. */
export const CODING_WRITE_MAX = 400_000
/** Rounds of tools in one answer of a coding chat: reading, changing and testing take many. */
export const CODING_MAX_ROUNDS = 30
/** Steps kept in a chat's record of actions. */
export const CODING_LOG_MAX = 300
/** Repositories in the list. */
export const CODING_REPOS_MAX = 50
/** Chats whose unsent text is kept on a device. */
export const DRAFTS_MAX = 50
/** Characters of one kept draft. */
export const DRAFT_CHARS_MAX = 20_000
/** Items in each list of «What I decided so far». */
export const DECISIONS_ITEMS_MAX = 15
/** Characters of one item of those lists. */
export const DECISIONS_ITEM_MAX = 240
/** Characters of the chat, the most recent, that the model reads to draw them. */
export const DECISIONS_CHAT_MAX = 60_000
/** Characters of the notes of a repository, which every coding chat on it reads. */
export const REPO_NOTES_MAX = 4000
/** Characters of the check command of a repository (for example `npx tsc --noEmit`). */
export const REPO_CHECK_MAX = 300
/** Bytes of a repository's instructions file (`AGENTS.md` and the like) read to offer it as notes: a bigger one is skipped. */
export const REPO_INSTRUCTIONS_FILE_MAX = 512 * 1024
/** Characters of the repository map the model gets from `mappa_repo`: about 1,000 tokens. */
export const REPO_MAP_CHARS = 4000
/** Source files a repository map reads; past this the rest is left out. */
export const REPO_MAP_FILES_MAX = 3000
/** Bytes of one source file read for the map: a bigger one is likely generated, and skipped. */
export const REPO_MAP_FILE_BYTES_MAX = 200_000
/** Bytes read in all for one map, so a huge repository cannot stall the reply. */
export const REPO_MAP_TOTAL_BYTES_MAX = 20_000_000
/** Repositories whose map is kept in memory between calls. */
export const REPO_MAP_CACHE_MAX = 8

/** Longest text the exact tools (JSON and table checks) take from the model. */
export const EXACT_TEXT_MAX = 100_000
/** Longest pretty-printed JSON handed back to the model after a check. */
export const EXACT_JSON_ECHO_MAX = 4000
/** Most days an exact date calculation may span, so a typo cannot freeze the loop. */
export const EXACT_DAYS_MAX = 366 * 400
/** Largest whole number written in words: 999 billion, still exact as a JavaScript number. */
export const EXACT_WORDS_MAX = 999_999_999_999
/** Most decimal digits of a number written in words. */
export const EXACT_WORDS_DECIMALS_MAX = 6
/** Most amounts or durations an exact tool adds in one call. */
export const EXACT_LIST_MAX = 100
/** Most minutes of break taken off a span of hours: a whole day. */
export const EXACT_PAUSE_MINUTES_MAX = 24 * 60
/** Most years of a loan or of compound interest the calculator takes. */
export const EXACT_FINANCE_YEARS_MAX = 100
/** Highest yearly rate, in percent, the loan functions of the calculator take. */
export const EXACT_RATE_MAX = 100

/** Minutes of no use after which Fioca locks. 0 means only when it starts. */
export const LOCK_MINUTES = [0, 1, 5, 15, 30, 60] as const
/** The choice the lock starts with once it is switched on. */
export const LOCK_MINUTES_DEFAULT = 15

/** Other computers with Fioca a phone can jump to, and the longest name given to one. */
export const PEERS_MAX = 5
export const PEER_NAME_MAX = 40

/** Rows of the comparison of two documents shown in the panel. */
export const COMPARE_ROWS_MAX = 1500

/** Lines of one document times lines of the other that are still compared one by one: about 64 MB. */
export const COMPARE_CELLS_MAX = 16_000_000

/** Characters of a photo kept with a message, as a data URL: a restored copy drops longer ones. */
export const IMAGE_URL_MAX = 2_000_000

/** Recent chats offered by «Add a chat here». */
export const MERGE_LIST_MAX = 8

/** Longest path of a file kept with an attachment. */
export const ORIGINAL_PATH_MAX = 1000

/** Weather, exchange rates and Wikipedia: how long one answer may take, and how large it may be. */
export const ONLINE_TOOL_TIMEOUT_MS = 15_000
export const ONLINE_TOOL_MAX_BYTES = 1_000_000
/** Days of weather forecast the model may ask for. */
export const WEATHER_DAYS_MAX = 7
/** Longest place name or Wikipedia search the model may send. */
export const ONLINE_QUERY_MAX = 120
/** Characters of a Wikipedia article handed to the model: its opening part, so small contexts stay free. */
export const WIKIPEDIA_TEXT_MAX = 4000
/** How long the day's exchange rates are kept before they are read again. */
export const EXCHANGE_RATES_KEEP_MS = 6 * 60 * 60 * 1000

/** Most study cards from one document, and the longest question or answer, in characters. */
export const STUDY_CARDS_MAX = 30
export const STUDY_TEXT_MAX = 400

/** Most pieces of one reading aloud, and the longest piece, in characters. */
export const SPEECH_PIECES_MAX = 80
export const SPEECH_PIECE_MAX = 400

/** Longest wait for one question of the model trial, loading of the model included, in milliseconds. */
export const TRIAL_ASK_MAX_MS = 5 * 60_000

/** How long a meeting recording no chat names is left: it may still be waiting in the box to be sent. */
export const MEETING_ORPHAN_AGE_MS = 24 * 60 * 60 * 1000

/** Numbers and dates listed under an answer as not found in its document, and the longest of each. */
export const UNCHECKED_FIGURES_MAX = 6

/** How many numbers of a document are tried as the two sides of a sum or a gap when checking a figure. */
export const SUM_VALUES_MAX = 400
export const UNCHECKED_FIGURE_CHARS = 40

/** Free space on the disk holding the chats and their copies under which Fioca warns, in bytes (5 GB). */
export const DISK_LOW_BYTES = 5 * 1024 ** 3

/** The least time between two disk-space notifications, in milliseconds. */
export const DISK_NOTICE_EVERY_MS = 24 * 60 * 60 * 1000

/** Battery charge (in percent) under which heavy automations wait for the charger. */
export const CHARGER_WAIT_PERCENT = 30

/** After how many days a missed study card comes back: the first time, then each time it is known. */
export const STUDY_REVIEW_DAYS = [1, 3, 7] as const

/** Longest pasted web address the link buttons are offered for, in characters. */
export const PASTED_LINK_MAX = 2000

/** The biggest export of ChatGPT or Claude read at all, and the longest text of one imported message. */
export const CHAT_IMPORT_FILE_MAX = 200 * 1024 * 1024
export const CHAT_IMPORT_MESSAGE_CHARS = 200_000
/** A question with buttons: the longest question, the choices it may offer, and the longest choice. */
export const CHOICE_QUESTION_MAX = 200
export const CHOICE_OPTIONS_MIN = 2
export const CHOICE_OPTIONS_MAX = 4
export const CHOICE_OPTION_MAX = 80
/** A saved request with blanks: how many fields it may ask, the longest name of one, and the longest value. */
export const PROMPT_FIELDS_MAX = 8
export const PROMPT_FIELD_NAME_MAX = 40
export const PROMPT_FIELD_VALUE_MAX = 500
/** «Quiz me» on study cards: the longest written answer, and how many missing words the correction lists. */
export const STUDY_REPLY_MAX = 2000
export const STUDY_MISSING_MAX = 6
/** «Save the work» in Coding: files one commit lists, longest subject and body of its message, and the diff the model reads. */
export const WORK_SAVE_FILES_MAX = 200
export const COMMIT_SUBJECT_MAX = 100
export const COMMIT_BODY_MAX = 2000
export const WORK_DIFF_CHARS = 12_000
/** Lists to tick (shopping, things to do): how many lists, items in one, longest item and name, items one card proposes. */
export const TICK_LISTS_MAX = 20
export const TICK_ITEMS_MAX = 200
export const TICK_ITEM_MAX = 200
export const TICK_LIST_NAME_MAX = 60
export const TICK_PROPOSAL_MAX = 20

/** A contact read from a business card: length of a field, and how many phone numbers. */
export const CONTACT_FIELD_MAX = 200
export const CONTACT_PHONES_MAX = 4

/** A recipe: how many ingredients and steps, and how long each. */
export const RECIPE_LINES_MAX = 60
export const RECIPE_LINE_MAX = 600
export const RECIPE_PEOPLE_MAX = 100

/** The longest sentence of the translator for two. */
export const FACE_TEXT_MAX = 2_000

/** A mail drafted by the model: length of the recipients and of the subject, and of the text. */
export const MAIL_LINE_MAX = 500
export const MAIL_BODY_MAX = 20_000
/** The longest link each system hands to the mail program whole: past it the text goes on the clipboard. */
export const MAIL_LINK_MAX = { windows: 2_000, others: 60_000 }

/** The collection of kept sheets, tables and charts: how many, how long a name, and the characters of each. */
export const KEPT_MAX = 200
export const KEPT_NAME_MAX = 80
export const KEPT_CHARS_MAX = 400_000
export const CHART_SOURCE_MAX = 20_000
/** How many times a change of a kept sheet is sent again to a computer that does not answer. */
export const KEPT_TRIES_MAX = 30
/** Bytes of a request that carries a sheet: its characters can take more than one each, plus the commas. */
export const KEPT_BODY_MAX = 2_000_000

/** The most changes between two spreadsheets written in the table; the rest is only counted. */
export const SHEET_DIFF_MAX = 60

/** The most changes between two texts written in the table (the rest is only counted), and the longest cell. */
export const TEXT_DIFF_MAX = 40
export const TEXT_DIFF_CELL_MAX = 240

/** The longest passage selected in an answer that the bar above the field offers to ask about or redo. */
export const QUOTE_MAX = 700
/** The most of the whole answer sent with a passage to redo, so the new one keeps its sense. */
export const PASSAGE_CONTEXT_MAX = 12_000
/** The longest passage the model may give back in place of the old one. */
export const PASSAGE_REPLY_MAX = QUOTE_MAX * 3
/** Earlier versions kept on an answer: by «Rifai» of the whole answer or of a passage. */
export const REPLY_VERSIONS_MAX = 2

/** The longest placeholder of `redact` (`[EMAIL_12]`): a half-written one is held back while an answer streams. */
export const REDACT_PLACEHOLDER_MAX = 12
export const DEVICE_NAME_MAX = 60

/** The most points of a chart the model writes in a reply; the rest is left out. */
export const CHART_POINTS_MAX = 24
/** The longest name of a point of a chart. */
export const CHART_NAME_MAX = 40
/** The longest title of a chart. */
export const CHART_TITLE_MAX = 80

/** The most rows of an expenses table the model writes in a reply; the rest is left out. */
export const EXPENSE_ROWS_MAX = 200
/** The longest description of an expense row. */
export const EXPENSE_TEXT_MAX = 80
/** The longest category name of an expense row. */
export const EXPENSE_CATEGORY_MAX = 40
/** The largest amount of an expense row, in euros: beyond it the row is left out. */
export const EXPENSE_AMOUNT_MAX = 1_000_000_000

/** A sheet name in a workbook: spreadsheets refuse a longer one. */
export const SHEET_NAME_MAX = 31

/** The search of models on Hugging Face: results shown, shortest text searched, longest text sent, wait in milliseconds. */
export const HUB_RESULTS_MAX = 8
export const HUB_QUERY_MIN = 3
export const HUB_QUERY_MAX = 80
export const HUB_TIMEOUT_MS = 8000

/** Longest part of an answer carried into a side question: the model reads all of it as context. */
export const ASIDE_QUOTE_MAX = 6000
/** Longest title of a chat, as a rename trims it. */
export const CHAT_TITLE_MAX = 80
/** Rows from which a table in an answer offers a filter: fewer are read at a glance. */
export const TABLE_FILTER_ROWS_MIN = 6
/** Longest date said in words that `calcola_data` reads with «interpreta». */
export const SPOKEN_DATE_MAX = 200
/** Longest formula of a sheet, in characters: longer ones are an error, never a long wait. */
export const SHEET_FORMULA_MAX = 500
/** Most rows, columns and characters per cell of a sheet opened from a table: more are cut. */
export const SHEET_ROWS_MAX = 500
export const SHEET_COLUMNS_MAX = 40
export const SHEET_CELL_MAX = 1000
/** How many changes of a sheet can be taken back. */
export const SHEET_UNDO_MAX = 100
/** Most groups a sum «per» another column of a spreadsheet gives back to the model. */
export const SHEET_GROUPS_MAX = 40
/** A chart drawn from a spreadsheet: how many charts in one answer, rows kept for all its bars, and length of one. */
export const SHEET_CHARTS_MAX = 3
export const SHEET_CHART_ROWS_MAX = 300
export const SHEET_CHART_LINE_MAX = 120
/** Longest expression the «risolvi» tool reads. */
export const SOLVE_TEXT_MAX = 300
/** Longest text a «qr» block of an answer holds: more would make a code too dense to read. */
export const QR_TEXT_MAX = 1000
/** Most roots «risolvi» gives back: past them an equation repeats itself (sin x = 0) and the answer says so. */
export const SOLVE_ROOTS_MAX = 20
/** Most parts an expression of «risolvi» may have: simplify and derivatives have no time limit of their own. */
export const SOLVE_NODES_MAX = 200
/** The PDF card: most pages of the result, files a PDF is divided into, fields of a form and length of a value. */
export const PDF_CARD_PAGES_MAX = 500
export const PDF_PARTS_MAX = 50
export const PDF_FIELDS_MAX = 200
export const PDF_FIELD_TEXT_MAX = 500
/** A drawn signature: characters of its picture as a data URL, and longest side in pixels it is kept at. */
export const SIGNATURE_IMAGE_MAX = 1_500_000
export const SIGNATURE_SIDE = 1200
/** Smallest width of a signature, as a part of the page, and fewest dark points a photo needs to hold one. */
export const SIGNATURE_WIDTH_MIN = 0.05
export const SIGNATURE_POINTS_MIN = 40
/** How long and with how much memory the thread that opens and writes PDFs may work. */
export const PDF_WORK_TIMEOUT_MS = 60_000
export const PDF_WORK_MEMORY_MB = 768
/** A presentation: most slides, most points on one, and the longest title or point. */
export const SLIDES_MAX = 30
export const SLIDE_POINTS_MAX = 10
export const SLIDE_TEXT_MAX = 300
/** Days the hint about the Home Screen stays away once closed. */
export const HOME_HINT_DAYS = 30
/** A letter: longest text, longest sender or recipient, longest subject, place, date or closing. */
export const LETTER_BODY_MAX = 20_000
export const LETTER_ADDRESS_MAX = 500
export const LETTER_LINE_MAX = 200
/** Deadlines of the documents: how far ahead they are listed, and how many marks «this is wrong» are kept. */
export const DEADLINES_AHEAD_MONTHS = 24
export const DEADLINES_HIDDEN_MAX = 500
/** The most days before a day that a reminder can come. */
export const REMINDER_BEFORE_MAX = 366

/** A deadline this many days away, or fewer, is marked as near. */
export const DEADLINE_SOON_DAYS = 14
/** The charges that come back in a statement: most shown, longest name, largest one in euros, and how far down its heading may be. */
export const RECURRING_MAX = 60
export const RECURRING_NAME_MAX = 60
export const RECURRING_AMOUNT_MAX = 1_000_000
export const RECURRING_HEAD_ROWS = 40
/** Quotes side by side: firms, items, longest name, and how much of a document is looked at to know it is a quote. */
export const QUOTE_FIRMS_MAX = 3
export const QUOTE_ITEMS_MAX = 80
export const QUOTE_TEXT_MAX = 120
export const QUOTE_KIND_CHARS = 1500
/** The menu of the week: days, and dishes of a day. */
export const WEEK_DAYS = 7
export const MENU_DISHES_MAX = 4
export const MENU_INGREDIENTS_CHARS = 2000
/** Longest title of a book or of a chapter. */
export const EPUB_TITLES_MAX = 160
/** Pairing another computer: how long its code is good, and how many wrong ones switch it off. */
export const PAIRING_MS = 2 * 60_000
export const PAIRING_TRIES = 5
export const DEVICE_USED_MS = 60_000
/** The server for the paired computers: connections at a time, and largest request to be paired. */
export const DEVICE_CONNECTIONS_MAX = 40
/** Of those, how many from one address: one computer alone cannot keep the others out. */
export const DEVICE_CONNECTIONS_EACH = 16
/** How long a connection may take to say who it is. */
export const DEVICE_HELLO_MS = 10_000
export const PAIRING_BODY_MAX = 2000
/** How long this computer waits for the server it is being paired with. */
export const PAIRING_TIMEOUT_MS = 10_000
/** Matches shown when looking for words in an open document: past these nobody goes through them one by one. */
export const FIND_MATCHES_MAX = 2000
/** Longest password of a PDF: the format itself stops at 127 bytes. */
export const PDF_PASSWORD_MAX = 127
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
