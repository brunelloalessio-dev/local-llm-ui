// The collection of kept sheets, tables and charts.
import type { Testi } from '../it'

export const kept: Testi['kept'] = {
  menu: 'Collection',
  title: 'Collection',
  subtitle: 'Texts, sheets, tables and charts you have kept.',
  none: 'Nothing yet',
  noneHint:
    'The “Keep” button of a sheet, a table or a chart puts it here, and the texts written with Fioca come by themselves.',
  all: 'All',
  kinds: { text: 'Texts', sheet: 'Sheets', table: 'Tables', chart: 'Charts' },
  one: { text: 'Text', sheet: 'Sheet', table: 'Table', chart: 'Chart' },
  nameless: { text: 'Untitled text', sheet: 'Sheet', table: 'Table', chart: 'Chart' },
  from: (chat) => `from the chat “${chat}”`,
  keep: 'Keep',
  done: 'Kept',
  doneChart: 'Kept in the Collection',
  keepChart: 'Keep the chart',
  sheetDone: 'Kept',
  sheetKept: 'Kept: changes are saved by themselves',
  actions: (name) => `Actions for ${name}`,
  rename: 'Rename',
  newName: 'New name',
  takeAway: 'Take out of the Collection',
  confirm: (name) => `Take “${name}” out of the Collection? It cannot be brought back.`,
  gone: 'It is gone.',
  failed: 'The computer does not answer: try again.',
  notSaved: 'The last change is not saved.',
  problems: {
    wrong: 'This cannot be kept.',
    big: 'It is too big for the Collection: download it.',
    full: 'The Collection is full: take something out.'
  }
}
