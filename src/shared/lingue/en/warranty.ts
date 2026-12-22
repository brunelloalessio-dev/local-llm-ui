import type { Testi } from '../it'

export const warranty: Testi['warranty'] = {
  title: 'Receipt and warranty',
  what: 'What you bought',
  day: 'Date of purchase',
  noDay: 'I can’t read the date: when did you buy it?',
  amount: 'Amount in euros',
  length: 'Warranty',
  months: (months) => (months % 12 ? `${months} months` : months === 12 ? '1 year' : `${months / 12} years`),
  project: 'Project',
  keep: 'Put in the project',
  no: 'No',
  until: (day) => `The warranty ends on ${day}.`,
  over: 'The warranty is already over.',
  kept: (document, project) => `“${document}” is in the project ${project}. You find it in This week.`,
  dropped: 'Left alone.',
  legal: 'Two years is the warranty by law in the EU. Fioca keeps the text of the receipt, not the photo.',
  check: 'Check date, amount and project.',
  document: (what) => `Receipt ${what}`
}
