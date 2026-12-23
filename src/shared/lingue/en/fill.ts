// A Word template filled with the rows of a sheet.
import type { Testi } from '../it'

export const fill: Testi['fill'] = {
  item: 'Fill in a Word template…',
  title: 'Fill in a Word template',
  subtitle: 'A Word file with fields in brackets, like [Name] or {{Name}}, and an Excel or CSV: a letter for each row.',
  pickWord: 'Choose the Word file',
  pickSheet: 'Choose the Excel or CSV',
  another: 'Change',
  pickWordTitle: 'The Word file with the fields to fill in',
  pickSheetTitle: 'The sheet with a row for each letter',
  folderTitle: 'Where the letters go',
  saveTitle: 'Save the letters',
  all: 'all',
  column: (number) => `Column ${number}`,
  inWord: 'In the Word file',
  inSheet: 'In the sheet',
  choose: (field) => `Where ${field} comes from`,
  none: 'Choose a column',
  same: 'The same text for all',
  sameText: (field) => `Text for ${field}`,
  rows: (rows) => (rows === 1 ? '1 row' : `${rows} rows`),
  holes: (count, list) => (count === 1 ? `1 incomplete: row ${list}` : `${count} incomplete: rows ${list}`),
  hidden: (count) =>
    count === 1
      ? '1 row is hidden in the sheet: it gets no letter.'
      : `${count} rows are hidden in the sheet: they get no letter.`,
  holesNote: 'Where a value is missing the field stays written in the letter, so that you see it.',
  unpaired: 'A field without a column stays as it is in the letter.',
  skip: 'Skip the incomplete rows',
  together: 'One Word file, a letter on each page',
  notTogether:
    'One Word file for each row: this template has fields in the header, notes or a different first page, which would not come out right in one file.',
  create: (count) => (count === 1 ? 'Create 1 letter' : `Create ${count} letters`),
  creating: 'Creating the letters…',
  preview: 'See the first',
  hidePreview: 'Hide',
  previewNote: 'Only the text: the Word file keeps its style, tables and pictures.',
  made: (count, where) => (count === 1 ? `1 letter created in “${where}”.` : `${count} letters created in “${where}”.`),
  failed: (count) =>
    count
      ? `I stopped after ${count === 1 ? '1 letter' : `${count} letters`}: check the space on the disk.`
      : 'The letters could not be created.',
  problems: {
    unreadable: 'I cannot open this file.',
    noFields: 'I find no fields in this Word file. Write them in brackets: [Name] or {{Name}}.',
    noRows: 'I find no rows under the names of the columns in this sheet.',
    tooBig: 'The file is too big: at most 20 MB and 1,000 rows.'
  }
}
