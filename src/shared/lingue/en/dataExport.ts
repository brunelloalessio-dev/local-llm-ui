// «Export my data»: the button in Settings › Data and the words of the folder it writes.
import type { dataExport as model } from '../it/dataExport'

export const dataExport: typeof model = {
  title: 'Export my data',
  note: 'A folder that opens even without Fioca: one page per chat, projects, prompts, automations and settings, without keys or tokens. It is not encrypted, even when your chats are. It is not for restoring chats: the copy above is for that.',
  button: 'Export…',
  pick: 'Choose where to put the folder',
  done: (path) => `Done: ${path}`,
  failed: 'Could not write the folder.',
  folder: 'Fioca - my data',
  files: {
    you: 'You',
    readme:
      '# My Fioca data\n\nFioca wrote this folder. Each chat is a Markdown page in the «chats» folder; the projects with their notes in «projects», with the text of their documents next to them; the saved prompts in «prompts»; the automations and the settings in the files next to them. API keys and tokens are not here.\n',
    instructions: 'Instructions',
    note: 'Note',
    automationsTitle: 'Automations',
    when: (time, days) => `At ${time}, ${days}`,
    on: 'on',
    off: 'off',
    days: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
    names: {
      readme: 'README',
      chats: 'chats',
      projects: 'projects',
      prompts: 'prompts',
      automations: 'automations',
      settings: 'settings',
      documents: 'documents'
    }
  }
}
