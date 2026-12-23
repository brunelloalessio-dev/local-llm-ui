// «Do it all»: one card with every action of a request, and one click.
import type { Testi } from '../it'

export const bundle: Testi['bundle'] = {
  answer: 'Everything is ready below: take out or correct what is not right, then confirm.',
  answerNoDay:
    'I prepared what can be done without the day. If you say it in the request, I add the event and the reminders.',
  event: (title) => `Event: ${title}`,
  reminder: (title) => `Reminder: ${title}`,
  list: (name) => `List: ${name}`,
  message: 'Message to send',
  messageHint: 'It is copied, you send it',
  chosen: (chosen, all) => `${chosen} of ${all}`,
  result: (done, failed) => `${done} done${failed ? `, ${failed} not` : ''}`,
  run: (count) => (count === 1 ? 'Do this one' : `Do these ${count}`),
  running: 'One moment…',
  retry: (count) => (count === 1 ? 'Try the one left again' : `Try the ${count} left again`),
  no: 'No, thanks',
  dropped: 'I did nothing.',
  things: (first, more) => (more ? `${first} and ${more} more` : first),
  listed: (count) => `In the list, ${count} ${count === 1 ? 'thing' : 'things'}`,
  copied: 'Copied',
  open: (name) => `Correct: ${name}`,
  title: 'Title',
  items: 'One thing per line',
  text: 'The message',
  wrong: 'Not done: check the words and the day.',
  copyFailed: 'Not copied: try again.',
  failed: 'Not done: try again.'
}
