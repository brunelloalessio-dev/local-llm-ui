import type { Testi } from '../it'

// External tools (MCP), in English.
export const tools: Testi['tools'] = {
  title: 'External tools',
  intro:
    'Programs on this computer that speak MCP: Fioca can use them in its answers. It always asks before using them. A program added here runs on the computer: only add ones you trust. If one goes online, what you pass to it may leave.',
  rules: 'They are not used with an online model or from the phone. With web search on, they ask first.',
  name: 'Name',
  namePlaceholder: 'Notes',
  command: 'Command',
  add: 'Add',
  remove: 'Remove',
  loading: 'One moment…',
  noAnswer: 'No answer. Check the command.',
  nothing: 'It offers no functions.',
  missing: 'A name and a command are needed.',
  tooMany: (max) => `At most ${max} programs can be added.`,
  tooManyTools: (max) => `At most ${max} functions on together.`,
  ask: (tool, server) => `Fioca wants to use “${tool}” (${server})`,
  allow: 'Allow',
  always: 'Always allow in this chat',
  deny: 'No',
  webWarning: 'Web is on: what I read could end up in a search.',
  offline: 'Turn Web off and use it',
  online: 'Use it with Web on',
  askCalendar: 'Fioca wants to read the Calendar',
  askReminders: 'Fioca wants to read your reminders',
  askDocuments: 'Fioca wants to search the project documents',
  waiting: 'Waiting for your yes…',
  using: (tool, server) => `Using “${tool}” (${server})…`,
  used: (tool, server) => `Used: ${tool} (${server})`,
  failed: (tool, server) => `Failed: ${tool} (${server})`,
  refused: (tool, server) => `Not allowed: ${tool} (${server})`
}
