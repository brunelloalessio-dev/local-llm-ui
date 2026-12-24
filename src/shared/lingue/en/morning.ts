import type { Testi } from '../it'

/** The morning sheet: today, what waits, what is outside. */
export const morning: Testi['morning'] = {
  menu: 'This morning',
  loading: 'Preparing the sheet…',
  today: 'Today',
  waiting: 'Waiting for you',
  outside: 'Outside',
  empty: 'Nothing planned and nothing waiting.',
  allDay: 'All day',
  calendar: 'Calendar',
  reminders: 'Reminders',
  late: 'Late reminder',
  documents: 'Documents',
  automations: 'Automations',
  stopped: {
    missed: (name, moment) => `Missed: ${name}, ${moment}`,
    failed: (name, moment) => `Did not work: ${name}, ${moment}`
  },
  forecast: 'Weather, Open-Meteo',
  news: 'News',
  supply: { light: 'electricity', gas: 'gas' },
  dearer: (supply, [now, days], [before, daysBefore]) =>
    `Dearer ${supply} bill: ${now} for ${days} days, before ${before} for ${daysBefore}`,
  weather: (min, max, rain) => `${min}° to ${max}°${rain === null ? '' : `, ${rain}% chance of rain`}`,
  states: {
    ok: () => '',
    off: (what) => `${what}: reading is off. You turn it on in Settings.`,
    absent: (what) => `${what}: not here.`,
    denied: (what) => `${what}: the Mac did not give permission to read.`,
    failed: (what) => `${what}: could not be read.`,
    cut: (what) => `${what}: there are more, these are the nearest.`
  },
  write: 'Write two lines',
  writing: 'Writing two lines…',
  byModel: 'Written by the model',
  problems: {
    model: 'Only a model that stays on this computer writes the two lines, when it is on and memory is free.',
    busy: 'The model is already answering: try again in a moment.',
    unsure: 'The two lines did not match the sheet, so they are not shown.'
  },
  choose: 'Choose what to show',
  place: 'Weather for',
  placeHint: 'Your town; empty, no weather',
  newsOn: 'News of the day',
  newsFrom: 'From',
  newsOther: 'Another RSS address',
  newsAdd: 'Add',
  newsWrong: 'It does not look like an address.',
  newsRemove: (name) => `Remove ${name}`,
  online:
    'For weather and news Fioca goes online: only the name of the town and the request to each newspaper go out, like opening its site.',
  every: 'Every morning at a time you choose: Automations › The morning sheet.',
  onComputer: 'The morning sheet opens in Fioca’s window on the computer.',
  chosenInside: 'You choose what to show in the sheet itself.'
}
