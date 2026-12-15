// The notice above the chat after the chats came back from a daily copy.

import type { Testi } from '../it'

export const restored: Testi['restored'] = {
  region: 'Chats back from a copy',
  fromCopy: (day: string) =>
    `The chats file was damaged: your chats came back from the copy of ${day}. What you wrote from that day on may be missing.`,
  noCopy:
    'The chats file was damaged and there was no copy to start again from. The damaged file was set aside in the Fioca data folder.',
  ok: 'Got it'
}
