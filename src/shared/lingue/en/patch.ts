// Changes to files the model proposes: the card under the answer, the sheet with the changes and the switch in the Settings.
import type { Testi } from '../it'

export const patch: Testi['patch'] = {
  gone: 'This card is gone.',
  off: 'Changes to files proposed by the model are switched off in the Settings.',
  noBackup: 'The old text is gone: it cannot be undone.',
  failed: 'The file could not be written.',
  cardTitle: (count) => `Proposed changes · ${count} ${count === 1 ? 'file' : 'files'}`,
  see: 'View',
  apply: 'Apply',
  applyAll: 'Apply all',
  no: 'Not now',
  applied: 'Changes applied.',
  undo: 'Undo',
  undone: 'Changes undone: the files are as before.',
  dropped: 'Changes not applied.',
  closed: 'Close',
  counts: (added, removed) => `+${added} −${removed}`,
  edit: (number) => `Edit ${number}`,
  before: 'Before',
  after: 'After',
  empty: '(nothing)',
  settings: {
    title: 'File changes proposed by the model',
    text: 'If you name a file in your message, the model may propose to change it. You see the changes and apply them with “Apply”: it never writes by itself. The old text is kept for 30 days and “Undo” puts it back, if the file has not been changed since.'
  }
}
