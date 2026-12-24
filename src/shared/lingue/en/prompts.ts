import type { CommandText } from '../../slashCommands'

import type { Testi } from '../it'

export const prompts: Testi['prompts'] = {
  title: 'My instructions',
  subtitle: 'Ready texts and procedures you use often. Type “/” in the message to find them.',
  none: 'No instructions yet',
  noneHint: 'Save the first one: a text you write often, or a procedure with its steps.',
  newPrompt: 'New ready text',
  newTitle: 'New ready text',
  all: 'All',
  name: 'Name',
  namePlaceholder: 'For example: Short summary',
  text: 'Text',
  textPlaceholder: 'For example: Summarise the following text in 5 points. Write {name} for a blank to fill in.',
  save: 'Save',
  use: 'Use',
  edit: 'Edit',
  remove: 'Delete',
  confirmRemove: (name) => `Delete “${name}”?`,
  missing: 'The text is needed.',
  failed: 'It did not work.',
  unreachable: 'Cannot reach the computer.',
  paletteWord: 'Ready text',
  slashLabel: 'Your instructions',
  slashNone: 'No instructions with these words.',
  slashEmpty: 'No instructions saved.',
  slashManage: 'Manage instructions…',
  commandBadge: 'Command',
  commands: [
    { id: 'new', name: 'new', hint: 'Opens a new chat' },
    { id: 'web', name: 'web', hint: 'Turns Web search on or off for this chat' },
    { id: 'think', name: 'think', hint: 'Turns reasoning on or off for this chat' },
    { id: 'plan', name: 'plan', hint: 'Turns “Plan” on or off: a plan first, then your Go' },
    { id: 'compact', name: 'summarise-chat', hint: 'Summarises the chat to free up context' },
    { id: 'model', name: 'model', hint: 'Changes the model of this chat: /model and the name' }
  ] as CommandText[],
  slashKeys: '↑↓ to choose · Enter to use · Esc to close · /examples for ideas',
  fieldsNote: 'Fill in the blanks: the request goes with these values.',
  fieldsSend: 'Send',
  fieldsCancel: 'Cancel',
  examplesLabel: 'Examples of requests',
  examplesNote: 'A small model does better with narrow requests. Pick one and change the parts in brackets.',
  examples: [
    {
      id: 'riassumi',
      nome: 'Summarise a text',
      testo: 'Summarise the following text in five points, one per line:\n\n[paste the text here]'
    },
    {
      id: 'traduci',
      nome: 'Translate',
      testo: 'Translate the following text into Italian, in a formal tone. Answer with the translation only:\n\n[text]'
    },
    {
      id: 'dati',
      nome: 'Pull out some data',
      testo:
        'From the following text take the name, the date and the amount and write them in a table with three columns:\n\n[paste the text here]'
    },
    {
      id: 'correggi',
      nome: 'Correct a text',
      testo: 'Correct the mistakes and the punctuation of the following text without changing its meaning:\n\n[text]'
    },
    {
      id: 'mail',
      nome: 'Write an email',
      testo: 'Write a five-line email to [who] about [reason], in a friendly tone and with no filler phrases.'
    },
    {
      id: 'spiega',
      nome: 'Explain something',
      testo: 'Explain [topic] to me in five lines, as to someone who has never heard of it.'
    },
    {
      id: 'confronta',
      nome: 'Compare two things',
      testo: 'Compare [first thing] and [second thing] in a table with three columns: criterion, first, second.'
    },
    {
      id: 'codice',
      nome: 'Write some code',
      testo: 'Write a [language] function that [what it must do]. Give me only the code, with a comment on each step.'
    }
  ],
  procedureWord: 'Procedure',
  procedureBadge: 'procedure',
  newProcedure: 'New procedure',
  newProcedureTitle: 'New procedure',
  asProcedure: 'This is a procedure',
  procedureHint: 'It is not pasted into the message: Fioca follows it to answer. Write one step per line.',
  notebook: 'Keeps a notebook',
  notebookPlaceholder: 'Empty: the model writes it after a use, if needed.',
  notebookHelp: 'What the procedure remembers from one use to the next. You can read and change it.',
  description: 'What it is for',
  descriptionPlaceholder: 'For example: Prepares the month-end close from the attached documents',
  procedureTextPlaceholder:
    'For example:\n1. Read the attached documents.\n2. List the deadlines.\n3. Write a five-line summary.',
  chosen: (name) => `Procedure: ${name}`,
  removeProcedure: 'Remove the procedure',
  importFile: 'Import a file',
  importEmpty: 'The file is empty.',
  importLong: 'The file is too long.',
  importDone: 'Procedure imported.',
  exportFile: 'Export'
}
