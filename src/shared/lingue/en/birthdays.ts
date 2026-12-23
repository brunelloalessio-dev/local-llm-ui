// The birthdays of the Mac's Contacts.
import type { Testi } from '../it'

export const birthdays: Testi['birthdays'] = {
  title: 'Show birthdays',
  text: 'Fioca reads only names and birthdays from the Mac’s Contacts, and shows them in “This week” and “This morning”. It does not keep them, they do not go to the phone and nothing is changed. The first time the Mac asks for permission.',
  source: 'Contacts',
  line: ({ name, age, leap }) => `${name}’s birthday${age ? `, ${age}` : ''}${leap ? ' (born on 29 February)' : ''}`,
  cut: 'There are very many birthdays in the Contacts: some may be missing.',
  write: 'Write wishes',
  writeTo: (name) => `Write wishes to ${name}`,
  draft: 'The draft of the wishes',
  another: 'Another',
  copy: 'Copy',
  copied: 'Copied',
  close: 'Close',
  note: 'Fioca sends nothing: copy it wherever you like.',
  wishes: (name, age) => [
    `Happy birthday, ${name}! Have a lovely day.`,
    `Happy birthday, ${name}! I hope you get to celebrate just the way you like. A big hug.`,
    age
      ? `${name}, ${age} today! Happy birthday: may it be a year full of good things.`
      : `Happy birthday, ${name}! May it be a year full of good things.`,
    `Happy birthday ${name}! Let’s catch up soon, maybe over a coffee.`
  ]
}
