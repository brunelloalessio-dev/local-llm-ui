import type { Testi } from '../it'

export const week: Testi['week'] = {
  menu: 'This week',
  title: 'This week',
  subtitle: 'Monday to Sunday. Fioca only reads.',
  loading: 'Reading the week…',
  absent: 'The Mac’s Calendar is not here.',
  off: 'Calendar and Reminders are off. They are turned on in Settings, on the computer.',
  denied: 'The Mac has not allowed reading. That is given in System Settings.',
  failed: 'I could not read all of it. Try again in a moment.',
  cut: 'There are more: these are the nearest.',
  empty: 'Nothing',
  allDay: 'All day',
  event: 'Event',
  reminder: 'Reminder',
  months: {
    title: 'The coming months',
    note: 'The deadlines of the documents and the events added from the chats, of all the projects.'
  },
  deadlines: {
    locale: 'en-GB',
    title: 'From your documents',
    note: 'Dates Fioca found in the documents of your projects, without the model. Check them: if one is wrong, remove it.',
    none: 'No deadlines in the next two years in the documents of your projects.',
    onComputer: 'The deadlines of your documents are shown in Fioca’s window on the computer.',
    kinds: {
      cancel: 'Last day to cancel',
      expiry: 'Expiry',
      renewal: 'Renewal',
      payment: 'To pay',
      warranty: 'End of the warranty'
    },
    page: (page) => `page ${page}`,
    inDays: (days) => (days === 0 ? 'today' : days === 1 ? 'tomorrow' : `in ${days} days`),
    remind: 'Remind me before',
    remove: 'Remove',
    removed: 'Removed from the list.',
    undo: 'Undo',
    beforeLabel: 'How long before',
    before: (days) => (days === 0 ? 'On the day' : days === 1 ? 'The day before' : `${days} days before`),
    preview: (title, day) => `“${title}”, on ${day}`,
    reminder: (kind, what, day) => `${kind}: ${what} (${day})`,
    gone: 'This deadline is gone, or that day is past.',
    writeOff: 'To add it, turn on “Propose events and reminders” in Settings › Calendar.'
  }
}
