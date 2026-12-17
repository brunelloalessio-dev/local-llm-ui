// «Your year with Fioca»: the end-of-year window and its button in the Settings.
export const year = {
  title: (year: number) => `Your year with Fioca, ${year}`,
  open: 'Show your year',
  note: 'Numbers counted on this computer from the chats that are here now. No text leaves it.',
  chats: 'chats of yours',
  sent: 'messages written',
  answers: 'answers received',
  automatic: 'chats from automations',
  busiest: (day: string, count: number) => `The busiest day: ${day}, ${count} messages`,
  topModel: (model: string) => `This year’s model: ${model}`,
  kept: (days: number) => `Chats are kept for ${days} days: older ones are not in the numbers.`,
  empty: 'Nothing to count yet: the numbers start with the next chat.',
  close: 'Close'
}
