import type { peers as model } from '../it/peers'

export const peers: typeof model = {
  settings: {
    title: 'Other computers with Fioca',
    note: 'If you have more than one computer with Fioca at home, the phone can jump from one to the other. Each computer has its own chats and access code: here you only note where to find it.',
    nameLabel: 'Computer label',
    namePlaceholder: 'Studio Mac',
    addressLabel: 'Computer address',
    addressPlaceholder: 'lume-studio.local',
    add: 'Add',
    remove: 'Remove',
    badAddress: 'A home address is needed: a name ending in .local, or an address like 192.168.1.20.',
    full: (max) => `At most ${max} computers.`,
    saveNote: 'It is saved with “Save”.'
  },
  menu: {
    title: 'Other computers',
    open: (name) => `Open ${name}`
  }
}
