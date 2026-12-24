import type { Testi } from '../it'

export const minutes: Testi['minutes'] = {
  title: 'From the meeting',
  answer: 'Here is what I found.',
  nothing: 'I found no decisions and nothing to do.',
  count: (decisions, tasks) =>
    [
      decisions && (decisions === 1 ? '1 decision' : `${decisions} decisions`),
      tasks && (tasks === 1 ? '1 task' : `${tasks} tasks`)
    ]
      .filter(Boolean)
      .join(', '),
  decided: 'Decided',
  todo: 'To do',
  listName: 'To do',
  toList: (count) => `Put in the list (${count})`,
  remind: (count) => `Remind me (${count})`,
  listed: 'in the list',
  reminded: (day) => `reminder on ${day}`,
  remindedFile: (day) => `file for the calendar, ${day}`,
  note: 'Every task comes from the words of the meeting. Reminders are for those with a day.',
  failed: 'They could not be added.'
}
