/** The ready-made automations, offered switched off in the list. Exported again by `automations.ts`. */
import type { ReadyAutomation } from './automations'
import { automations as ITALIAN } from './lingue/it/automations'

/** The ready-made automation that prepares the month's closing from a project's documents. */
export const MONTH_CLOSE_ID = 'pronta-chiusura-mese'
/** The ready-made automation that prepares the morning sheet. ! It writes no chat: the page stays in the window. */
export const MORNING_ID = 'pronta-mattino'
/** The ready-made automation that reminds of the diary in the evening. ! It writes nothing: its notice opens the sheet. */
export const DIARY_ID = 'pronta-diario'

/** Whether an automation opens a sheet of the window instead of writing a chat: only its hour can change. */
export const opensSheet = (id: string): boolean => id === MORNING_ID || id === DIARY_ID

/**
 * The proposals shown switched off in the list. The id is fixed: once saved, a proposal
 * is not offered again even if renamed, and it comes back when deleted.
 */
export const READY_AUTOMATIONS: ReadyAutomation[] = [
  {
    id: MORNING_ID,
    ...ITALIAN.presets[MORNING_ID],
    ora: '07:00',
    giorni: [0, 1, 2, 3, 4, 5, 6],
    quadernoId: '',
    // The Calendar and the documents are on the page: weather and news are read by the program.
    webSearch: false,
    mode: 'chat',
    attiva: false
  },
  {
    id: DIARY_ID,
    ...ITALIAN.presets[DIARY_ID],
    ora: '21:30',
    giorni: [0, 1, 2, 3, 4, 5, 6],
    quadernoId: '',
    webSearch: false,
    mode: 'chat',
    attiva: false
  },
  {
    id: 'pronta-notizie',
    ...ITALIAN.presets['pronta-notizie'],
    ora: '12:30',
    giorni: [0, 1, 2, 3, 4, 5, 6],
    quadernoId: '',
    webSearch: true,
    mode: 'chat',
    attiva: false
  },
  {
    id: 'pronta-settimana',
    ...ITALIAN.presets['pronta-settimana'],
    ora: '07:00',
    giorni: [1],
    quadernoId: '',
    // It is about personal facts, which must not end up in a search.
    webSearch: false,
    mode: 'chat',
    attiva: false
  },
  {
    id: 'pronta-novita',
    ...ITALIAN.presets['pronta-novita'],
    ora: '08:00',
    giorni: [1, 2, 3, 4, 5],
    quadernoId: '',
    webSearch: true,
    mode: 'chat',
    attiva: false,
    // Days with nothing new stay quiet.
    onlyIfChanged: true
  },
  {
    id: 'pronta-offerte',
    ...ITALIAN.presets['pronta-offerte'],
    ora: '09:00',
    giorni: [6],
    quadernoId: '',
    webSearch: true,
    mode: 'chat',
    attiva: false
  },
  {
    id: 'pronta-digest-settimana',
    ...ITALIAN.presets['pronta-digest-settimana'],
    // Sunday evening: the week is over and there is time to read.
    ora: '18:00',
    giorni: [0],
    quadernoId: '',
    webSearch: true,
    mode: 'chat',
    attiva: false
  },
  {
    id: 'pronta-pagina',
    ...ITALIAN.presets['pronta-pagina'],
    ora: '09:00',
    giorni: [1, 2, 3, 4, 5],
    quadernoId: '',
    webSearch: true,
    mode: 'chat',
    attiva: false,
    onlyIfChanged: true
  },
  {
    id: MONTH_CLOSE_ID,
    ...ITALIAN.presets[MONTH_CLOSE_ID],
    ora: '09:00',
    giorni: [1, 2, 3, 4, 5],
    // The last working day: the list arrives while there is still time to act on it.
    monthDay: 'lastWorkday',
    // Shown only with a project that has documents: `readyToShow` puts the first one here.
    quadernoId: '',
    // Policies and contracts must not end up in a web search.
    webSearch: false,
    mode: 'chat',
    attiva: false
  }
]
