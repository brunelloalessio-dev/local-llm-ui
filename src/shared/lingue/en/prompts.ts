import type { Testi } from '../it'

export const prompts: Testi['prompts'] = {
  title: 'My prompts',
  subtitle: 'Texts you use often. Type “/” in the message to find them.',
  none: 'No prompts yet. Save the first one.',
  newPrompt: 'New prompt',
  newTitle: 'New prompt',
  all: 'All',
  name: 'Name',
  namePlaceholder: 'For example: Short summary',
  text: 'Text',
  textPlaceholder: 'For example: Summarise the following text in 5 points.',
  save: 'Save',
  use: 'Use',
  edit: 'Edit',
  remove: 'Delete',
  confirmRemove: (name) => `Delete “${name}”?`,
  missing: 'The text is needed.',
  failed: 'It did not work.',
  unreachable: 'Cannot reach the computer.',
  paletteWord: 'Prompt',
  slashLabel: 'Your prompts',
  slashNone: 'No prompts with these words.',
  slashEmpty: 'No prompts saved.',
  slashManage: 'Manage prompts…',
  slashKeys: '↑↓ to choose · Enter to use · Esc to close'
}
