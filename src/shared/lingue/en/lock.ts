import type { lock as model } from '../it/lock'

export const lock: typeof model = {
  screen: {
    title: 'Fioca is locked',
    text: 'Your chats stay hidden until you prove it is you.',
    unlock: 'Unlock with Touch ID',
    failed: 'It did not work. Try again.'
  },
  settings: {
    title: 'Lock with Touch ID',
    note: 'Hides the Fioca window until you use Touch ID or the Mac password. Phones and other computers are not affected: the access code protects them.',
    unavailable: 'This computer has no Touch ID: the lock is not available.',
    onlyOnMac: 'The lock is set on the computer, with Fioca open, on a Mac with Touch ID.',
    after: 'Lock after',
    afterNote: 'The time without touching the keyboard or the mouse.',
    atStart: 'Only when it opens',
    minutes: (minutes) => (minutes === 60 ? '1 hour' : minutes === 1 ? '1 minute' : `${minutes} minutes`),
    sleep: 'Also lock when the Mac sleeps',
    sleepNote: 'And when the screen locks, for example closing the lid. Off to start with.',
    now: 'Lock now',
    nowNote: 'From the Chat menu, or with ⌥⌘L.'
  }
}
