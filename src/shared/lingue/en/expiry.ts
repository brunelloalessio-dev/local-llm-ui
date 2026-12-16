// The warnings before chats are deleted.
import type { Testi } from '../it'

export const expiry: Testi['expiry'] = {
  when: (days) => (days <= 0 ? 'from today' : days === 1 ? 'from tomorrow' : `in ${days} days`),
  within: (days) => (days === 1 ? 'by tomorrow' : `within ${days} days`),
  sentence: (count, when) => `${count} ${count === 1 ? 'chat will be deleted' : 'chats will be deleted'} ${when}.`,
  forever: 'set 0 days (forever) in the Settings on the computer.',
  full: (forever) => `You already have two chats pinned: to lose no more, ${forever}`,
  pinHint: 'To keep one, pin it to the top.',
  onlyTwo: (hint, forever) => `${hint} Only two can be pinned: to keep them all, ${forever}`,
  region: 'Chats about to be deleted',
  onReopen: 'It happens when Fioca reopens on the computer.',
  show: 'See which',
  ok: 'OK',
  title: 'Expiring chats',
  none: 'No chat is about to be deleted. You decide that in Settings › Data.',
  goes: (when) => `Deleted ${when}`,
  pin: 'Pin',
  pinNamed: (title) => `Pin ${title}`,
  openingIsNotEnough: 'Opening it is not enough to keep it.'
}
