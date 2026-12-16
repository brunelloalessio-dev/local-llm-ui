import type { Testi } from '../it'

export const projects: Testi['projects'] = {
  first: 'Personal',
  newTitle: 'New project',
  editTitle: 'Project instructions',
  subtitle: 'They apply to every chat in the folder.',
  name: 'Name',
  namePlaceholder: 'For example: Home',
  instructions: 'Instructions',
  instructionsPlaceholder:
    'What it is about and how to answer. For example: we are redoing the bathroom, keep it short and give prices in euros.',
  notes: 'Things to remember',
  notesPlaceholder: 'Facts, measurements, names, deadlines.',
  sources: 'Sites to read for the digest',
  sourcesPlaceholder: 'One site or feed per line.',
  model: 'Model',
  modelDefault: (name: string) => `The usual one (${name})`,
  modelHint: 'New chats of this project start with this model.',
  procedure: 'Starting procedure',
  procedureNone: 'None',
  procedureHint: 'Applies to the first message of every chat in the project.',
  openAsFile: 'Open the things to remember as a file',
  fileFailed: 'The file does not open.',
  remove: 'Delete project',
  confirmRemove: (name: string) =>
    `Delete the project “${name}”? The chats stay, outside the folder. Instructions and things to remember are lost.`,
  save: 'Save',
  create: 'Create'
}
