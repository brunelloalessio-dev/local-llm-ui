// The marks put on a PDF while reading it.
import type { Testi } from '../it'

export const marks: Testi['marks'] = {
  colours: { yellow: 'Highlight in yellow', green: 'Highlight in green', pink: 'Highlight in pink' },
  note: 'Note',
  noteHint: 'Highlight and write a note',
  notePlaceholder: 'Write the note…',
  noteDone: 'Done',
  remove: 'Remove the mark',
  mark: (note) => (note ? `Mark with the note: ${note}` : 'Mark: open it to write a note or remove it'),
  inFile: (text) => `Note in the file: ${text}`,
  closeNote: 'Close the note',
  count: (count, notes) =>
    [count === 1 ? '1 mark' : `${count} marks`, notes && (notes === 1 ? '1 note' : `${notes} notes`)]
      .filter(Boolean)
      .join(' · '),
  notSaved: 'to save in a copy',
  save: 'Save a copy',
  saving: 'Saving…',
  saved: (name) => `Copy saved: ${name}`,
  downloaded: 'Copy downloaded.',
  signed: 'The PDF was signed: in the copy the digital signature is no longer valid.',
  failed: 'The copy could not be written.',
  locked: 'The PDF is protected by a password: it cannot be marked here.',
  suffix: 'marked'
}
