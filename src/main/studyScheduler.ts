// When a study card comes back, worked out by `ts-fsrs` (FSRS-6). Only here: the page asks the computer.
import { DefaultScheduler, Rating } from 'ts-fsrs'
import { STUDY_AWAY_MAX } from '../shared/limits'
import type { StudyMemory } from '../shared/studyReview'

const DAY_MS = 24 * 60 * 60 * 1000

/** Made once. Whole days, no steps of minutes and no chance: a card is for a day, and the same answer gives the same day. */
const scheduler = DefaultScheduler({
  version: 'FSRS-6',
  enableShortTerm: false,
  enableFuzz: false,
  maximumInterval: STUDY_AWAY_MAX
})

/**
 * What to remember of a card after an answer.
 *
 * @param index - which card of the deck
 * @param memory - what was remembered, or null for a card never answered
 * @param knew - whether the person knew it
 * @param now - the current moment, in milliseconds
 * @returns the new memory. One to review again comes back tomorrow, whatever it was before
 */
export async function reviewed(
  index: number,
  memory: StudyMemory | null,
  knew: boolean,
  now: number
): Promise<StudyMemory> {
  const { newCard, review } = await bound()
  const fresh = newCard(new Date(now))
  const card = memory
    ? {
        ...fresh,
        stability: memory.stability,
        difficulty: memory.difficulty,
        state: 2 as const,
        scheduleStatus: 'review' as const,
        dueAt: new Date(memory.due),
        // ! A clock put back would make the last answer a thing to come, which the library refuses.
        lastReviewAt: new Date(Math.min(memory.last, now)),
        reps: memory.reps,
        lapses: memory.lapses
      }
    : fresh
  const { card: next } = review(card, knew, new Date(now))
  const due = new Date(next.dueAt).getTime()
  return {
    i: index,
    stability: next.stability,
    difficulty: next.difficulty,
    due: knew ? due : Math.min(due, now + DAY_MS),
    last: now,
    reps: next.reps,
    lapses: next.lapses
  }
}

/** The two things used of the library, in one place. */
async function bound() {
  const ready = await scheduler
  type Card = ReturnType<typeof ready.newCard>
  return {
    newCard: (now: Date): Card => ready.newCard({ now }),
    review: (card: Card, knew: boolean, now: Date) =>
      ready.review({ card, grade: knew ? Rating.Good : Rating.Again, now })
  }
}

/**
 * In how many days a card would come back if the person knew it now.
 *
 * @param memory - what is remembered of it, or null
 * @param now - the current moment, in milliseconds
 * @returns whole days, at least one
 */
export async function daysIfKnown(memory: StudyMemory | null, now: number): Promise<number> {
  const { due } = await reviewed(0, memory, true, now)
  return Math.max(1, Math.round((due - now) / DAY_MS))
}
