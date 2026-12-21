// The computers paired with this one, and the server this one is paired with.
import type { Testi } from '../it'

export const devices: Testi['devices'] = {
  title: 'Paired computers',
  note: 'Another computer of yours can use and manage this Fioca, with a key of its own.',
  locale: 'en-GB',
  since: (day) => `since ${day}`,
  used: (day) => `used on ${day}`,
  never: 'never used',
  remove: 'Remove',
  add: 'Add a computer',
  stop: 'Cancel',
  how: 'On the other computer: Settings › Phone › “Use the Fioca of another computer”. Write the address and the code there.',
  address: 'Address',
  code: 'Code',
  left: (time) => `Good for ${time} more, once only.`,
  mark: (mark) => `Mark: ${mark}. It must be the same on both screens.`,
  problems: {
    closed: 'First turn off “Only this computer”, above, and save.',
    unsafe: 'This computer can’t keep the key safe, so it can’t be paired here.',
    offline: 'This computer is not on the home network.',
    busy: 'The port needed to pair is taken by another program. Close it, or restart the computer, and try again.',
    address: 'Write the address as you see it on the other screen, such as 192.168.1.20:8788.',
    code: 'The code is wrong or has expired. Show a new one on the other computer.',
    silent: 'Nobody answers at that address. Check that Fioca is open and on the same network.',
    revoked: 'That computer has taken this one off its list. Forget it and pair it again.',
    changed:
      'That computer no longer has the same certificate, so nothing is sent. If you reinstalled it, forget it and pair it again.'
  },
  permissions: 'What they can change from there',
  connections: { name: 'Model and server', note: 'Where the model runs, the addresses and the API key.' },
  services: { name: 'Services', note: 'Telegram, waiting for the charger, opening at login.' },
  onlyHere: 'Always only here: run programs, change files, days of the chats, copies, encryption.',
  other: {
    title: 'Use the Fioca of another computer',
    note: 'The one that stays on at home. Its chats stay there, and open in a window of their own.',
    pair: 'Pair',
    open: 'Open',
    forget: 'Forget',
    paired: (address) => `Paired with ${address}`
  }
}
