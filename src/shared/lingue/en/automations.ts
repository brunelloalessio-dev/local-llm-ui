import type { Testi } from '../it'

/** Short month names, so that a date cannot be read the other way round. */
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
/** Two digits, with a leading zero. */
const pad = (n: number) => String(n).padStart(2, '0')

export const automations: Testi['automations'] = {
  cardTitle: 'I suggest this automation',
  cardCreate: 'Create',
  cardChange: 'Change',
  cardNo: 'No',
  cardCreated: 'Automation created and on. You will find it in Automations.',
  cardDropped: 'Suggestion dropped.',
  cardOpened: 'Opened in Automations to change it.',
  title: 'Automations',
  subtitle: 'They run while the computer is on and Fioca is open.',
  none: 'No automations yet.',
  readOnlyNote: 'To change them from here, turn on the access code in the computer’s Settings.',
  lightNew: 'Light a new one',
  newTitle: 'New automation',
  all: 'All',
  name: 'Name',
  namePlaceholder: 'For example: Lunchtime news',
  request: 'What it should ask',
  requestPlaceholder: 'For example: tell me today’s news in a few lines.',
  time: 'At what time',
  alert: 'Notify me',
  alertAlways: 'Always',
  alertChanged: 'Only if it changes',
  alertHelp:
    'With «Only if it changes» the notification comes only if the answer differs from the last run’s. The chat is still written.',
  folder: 'Folder to watch',
  folderHelp:
    'At every run it reads the new files of this folder. It stays on this computer: it does not run with an online model.',
  folderPick: 'Choose folder',
  folderRemove: 'Remove',
  notes: 'Notebook',
  notesBack: 'Undo',
  notesPlaceholder: 'Empty: the model writes it at the end of a run, if needed.',
  notesHelp: 'What the automation remembers from one run to the next. You can read and change it.',
  onDays: 'On which days',
  answerKind: 'Kind of answer',
  project: 'Project',
  noProject: 'None',
  procedure: 'Procedure',
  noProcedure: 'None',
  web: 'Search the web',
  save: 'Save',
  saveAndTry: 'Save and try',
  tryNow: 'Try now',
  waitForReply: 'Wait for the answer to finish.',
  remove: 'Delete',
  confirmRemove: (name: string) => `Delete “${name}”? The chats it already made stay.`,
  missing: 'It needs a name, the request, a time and at least one day.',
  failed: 'That did not work.',
  unreachable: 'I cannot reach the computer.',
  off: 'Off',
  switchOn: 'Switch on',
  switchOff: 'Switch off',
  switchOnNamed: (name: string) => `Switch on “${name}”`,
  switchOffNamed: (name: string) => `Switch off “${name}”`,
  dayNames: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
  shortDays: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
  everyDay: 'Every day',
  mondayToFriday: 'Monday to Friday',
  weekend: 'Weekends',
  every: (day: string) => `Every ${day}`,
  // Names of days keep their capital letter.
  midSentence: (repetition: string) => repetition.replace(/^(Every|Weekends)/, (word) => word.toLowerCase()),
  asap: 'Runs as soon as it can',
  today: 'Today',
  tomorrow: 'Tomorrow',
  neverRun: 'It has not run on its own yet.',
  moment: (when: Date, isToday: boolean) =>
    `${isToday ? 'today' : `on ${when.getDate()} ${MONTHS[when.getMonth()]}`} at ${pad(when.getHours())}:${pad(when.getMinutes())}`,
  lastRun: (moment: string) => `Last time: ${moment}.`,
  failedRun: (moment: string) => `Tried ${moment}: it has not worked yet.`,
  readyHint: 'Ready: tap the candle',
  readyOn: (repetition: string) => `Ready · ${repetition}`,
  digestName: 'Morning digest',
  digestReady: 'Today’s digest is ready.',
  digestTitle: (date) => `Digest of ${date}`,
  digestRequest: (withSources) => {
    const opening = withSources
      ? 'Start from the sources of the project, then search the web for the rest'
      : 'Search the web'
    return `Give me the digest of today’s news, in Italy and around the world. ${opening}, read the useful pages and cite your sources.`
  },
  replyReady: (name: string) => `“${name}”: the answer is ready.`,
  presets: {
    'pronta-notizie': {
      nome: 'Lunchtime news',
      richiesta:
        'Tell me today’s main news, in my country and in the world, in a few lines. Search the web, read the useful pages and cite your sources.'
    },
    'pronta-settimana': {
      nome: 'My week',
      richiesta:
        'Let’s get my week ready. Read my Calendar for the next 7 days and my reminders that are late or due this week, and sum them up in a few lines: one day at a time, then what is late. Add what you remember about me only if it helps. If you cannot read the Calendar or the reminders, say so in one line and ask me what I have on: never make up appointments, dates or deadlines.'
    }
  }
}
