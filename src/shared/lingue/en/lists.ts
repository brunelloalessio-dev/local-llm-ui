import type { Testi } from '../it'

export const lists: Testi['lists'] = {
  menu: 'Lists',
  title: 'My lists',
  subtitle: 'Shopping, things to do. They can be ticked from the phone too.',
  none: 'No lists yet',
  noneHint: 'Write something below, or ask “add milk to the shopping”.',
  begin: 'Start a list',
  listName: 'List',
  newItem: 'What to add',
  newList: 'New list',
  addTo: (name) => `Add to ${name}…`,
  count: (count) => String(count),
  add: 'Add',
  clear: 'Remove the ticked ones',
  restart: 'Put everything back to do',
  defaultName: 'Shopping',
  cardTitle: (name) => `List “${name}”`,
  cardAdd: (count) => (count === 1 ? 'Add' : `Add the ${count}`),
  cardNo: 'Not now',
  cardAdded: (name) => `Added to “${name}”.`,
  cardDropped: 'Not added.',
  full: 'There are already too many lists.'
}
