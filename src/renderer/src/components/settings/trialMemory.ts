// The outcome of «Try» for each model, kept on this computer only (the window's storage): a trial
// warms the Mac for a couple of minutes, so it is not repeated just to see the result again.
import type { ToolTrialResult } from '../../../../shared/setupTypes'
import { isObject } from '../../../../shared/validate'

/** One kept trial: the outcome and when it ran, in milliseconds. */
export type SavedTrial = ToolTrialResult & { at: number }

const KEY = 'lume-prove-modelli'

/** The storage used: the window's, or a stand-in in the tests. */
type Store = Pick<Storage, 'getItem' | 'setItem'>

/**
 * The trials kept, by model, checking each entry.
 *
 * @param store - where they are kept
 * @returns the valid ones; none when nothing is kept or it cannot be read
 */
export function readTrials(store: Store = localStorage): Record<string, SavedTrial> {
  try {
    const raw: unknown = JSON.parse(store.getItem(KEY) ?? '{}')
    if (!isObject(raw)) return {}
    const kept: Record<string, SavedTrial> = {}
    for (const [model, value] of Object.entries(raw as Record<string, Partial<SavedTrial>>)) {
      const numbers = [value?.right, value?.acceptable, value?.wrong, value?.total, value?.seconds, value?.at]
      if (numbers.every((n) => Number.isFinite(n))) kept[model] = value as SavedTrial
    }
    return kept
  } catch {
    return {}
  }
}

/**
 * Keeps the outcome of a trial in place of the model's previous one.
 *
 * @param model - the model tried
 * @param result - how it went
 * @param at - when, in milliseconds
 * @param store - where to keep it
 */
export function saveTrial(model: string, result: ToolTrialResult, at: number, store: Store = localStorage): void {
  try {
    store.setItem(KEY, JSON.stringify({ ...readTrials(store), [model]: { ...result, at } }))
  } catch {
    /* a full or blocked storage only loses the memory of the trial */
  }
}
