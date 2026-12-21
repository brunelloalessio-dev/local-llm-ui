import type { Testi } from '../it'

export const pdfPassword: Testi['pdfPassword'] = {
  title: 'This PDF has a password',
  field: 'Password of the PDF',
  wrong: 'Not this one. Try again.',
  note: 'Fioca uses it to open the file, then forgets it.',
  leave: 'Leave it',
  open: 'Open',
  textOnly: 'Without the password you don’t see the pages: this is the text Fioca read.',
  leftOut: (name) => `“${name}” has a password and was not added.`
}
