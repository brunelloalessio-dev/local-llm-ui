// What the computer is doing, and the steps that stay above an answer.
import type { Testi } from '../it'

export const activity: Testi['activity'] = {
  loading: (model) => `The model “${model}” is not in memory. Loading it now: it can take a minute.`,
  round: (round, total) => `Step ${round} of ${total}…`,
  maths: 'Doing the sums…',
  converted: 'Conversion',
  dated: 'Date calculation',
  checked: 'Format check',
  delegating: 'A helper is searching and reading…',
  delegated: 'Research handed to a helper',
  unknownTool: 'Unknown tool…',
  searching: (query) => `Searching: ${query}`,
  reading: (site) => `Reading ${site}…`,
  thePage: 'the page',
  askingAgain: 'The model has not written yet: asking it for the final answer…',
  documentPart: (part, total) => `Reading the document: part ${part} of ${total}…`,
  summaryPart: (part, total) => `Summarising the chat: part ${part} of ${total}…`,
  search: 'search',
  page: 'page',
  searchFailed: (subject) => `Search failed: ${subject}`,
  readFailed: (subject) => `Could not read: ${subject}`,
  untitled: 'Untitled',
  noResults: 'No results.',
  emptyQuery: 'empty query',
  searched: (query) => `I searched: ${query}`,
  read: (title) => `I read: ${title}`,
  wrongSum: (sum) => `Sum to redo: ${sum}`,
  calculated: (sum) => `I calculated: ${sum}`
}
