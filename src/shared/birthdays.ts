/**
 * The birthdays of the Mac's Contacts: whose day falls in a week, and how old they are. Logic only: the reading is in
 * `main/birthdays.ts`, and nothing of it ever leaves the computer's window.
 */
import { BIRTHDAY_AGE_MAX, BIRTHDAY_NAME_MAX, BIRTHDAYS_MAX } from './limits'
import { isObject, oneLine } from './validate'

/** Somebody in the Contacts; `year` only when their card has it. */
export type Person = { name: string; month: number; day: number; year?: number }

/** What the helper answered. */
export type BirthdaysReading = { people: Person[]; cut: boolean } | { error: string }

/** A birthday on a day. `age` is missing when the year is not known; `leap` when the real day is 29 February. */
export type Birthday = { day: string; name: string; age?: number; leap?: true }

/** Reads the answer of the helper, not trusted. */
export function parseBirthdays(raw: string): BirthdaysReading {
  let value: unknown
  try {
    value = JSON.parse(raw)
  } catch {
    return { error: 'internal' }
  }
  if (!isObject(value)) return { error: 'internal' }
  if (!Array.isArray(value.people)) return { error: oneLine(value.error, 40) || 'internal' }
  const people = value.people.filter(isObject).flatMap((item): Person[] => {
    const name = oneLine(item.name, BIRTHDAY_NAME_MAX)
    const [month, day, year] = [item.month, item.day, item.year].map((part) =>
      Number.isInteger(part) ? Number(part) : 0
    )
    // 2028 is a leap year: every real day is one of its days.
    const real = new Date(Date.UTC(2028, month - 1, day))
    if (!name || month < 1 || real.getUTCMonth() !== month - 1 || real.getUTCDate() !== day) return []
    return [{ name, month, day, ...(year > 0 && { year }) }]
  })
  return { people: people.slice(0, BIRTHDAYS_MAX), cut: value.cut === true }
}

/** Whether a year has a 29 February. */
const isLeap = (year: number): boolean => (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0

/**
 * The birthdays on some days.
 *
 * ! Who was born on 29 February has their day on the 28th when the year has no 29th, and never twice.
 *
 * @param days - as `yyyy-MM-dd`, also across two years
 * @param people - from the Contacts
 * @returns them in the order of the days, by name inside a day; the same person once
 * @example birthdaysOn(['2027-02-28'], [{ name: 'Ada', month: 2, day: 29, year: 2000 }]) // [{ …, age: 27, leap: true }]
 */
export function birthdaysOn(days: string[], people: Person[]): Birthday[] {
  const found = days.flatMap((key) => {
    const [year, month, day] = key.split('-').map(Number)
    return people.flatMap((person): Birthday[] => {
      const leap = person.month === 2 && person.day === 29 && !isLeap(year)
      if (person.month !== month || (leap ? 28 : person.day) !== day) return []
      const age = person.year === undefined ? 0 : year - person.year
      return [
        {
          day: key,
          name: person.name,
          ...(age > 0 && age <= BIRTHDAY_AGE_MAX && { age }),
          ...(leap && { leap: true as const })
        }
      ]
    })
  })
  const seen = new Set<string>()
  return found
    .filter(({ day, name }) => !seen.has(`${day} ${name}`) && seen.add(`${day} ${name}`))
    .sort((a, b) => a.day.localeCompare(b.day) || a.name.localeCompare(b.name))
}
