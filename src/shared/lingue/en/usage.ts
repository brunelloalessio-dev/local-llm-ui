// The small summary of how the models were used, in the Data tab of the Settings.
export const usage = {
  title: 'How the models are doing',
  trials: 'Tool trials',
  trialLine: (right: number, total: number, seconds: string, day: string) =>
    `${right} of ${total} · ${seconds} s per question · ${day}`,
  note: 'Only numbers, on this computer: which model, how long it took, how full the context was and on which kind of request it failed. No chat text.',
  show: 'Show',
  empty: 'Nothing to show yet: the numbers start with the next answer.',
  period: (days: number) => `Last ${days} days`,
  answers: 'Answers',
  seconds: 'Seconds per answer',
  context: 'Context used',
  total: 'In all',
  busiestDay: (count: number) => `Busiest day: ${count}`,
  votes: 'Votes',
  errors: 'Errors',
  /** The kinds of request in the line of errors. */
  failedKinds: {
    photo: 'with photos',
    document: 'with documents',
    long: 'long message',
    web: 'with the web',
    coding: 'in Coding'
  },
  votesNote: 'Votes count the answers whose chat is still here.',
  votesOf: (good: number, bad: number) => `${good} good · ${bad} to improve`,
  contextOf: (token: number, percent: number) => `${token} tokens (${percent}%)`,
  weekOf: (now: number, before: number) => `This week ${now} s, the week before ${before} s`,
  slower: 'slower',
  faster: 'faster',
  reset: 'Reset the numbers',
  resetDone: 'Numbers reset. Votes stay on the answers.'
}
