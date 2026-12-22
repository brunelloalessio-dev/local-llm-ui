/**
 * The list of steps the model writes for a request that takes more than one, ticked while it works.
 * Pure logic: what the model sends, and what comes back from disk or from another device.
 */
import { PLAN_STEPS_MAX, PLAN_STEP_MAX } from './limits'
import { isObject, oneLine } from './validate'

/** The steps of one answer; the first `done` of them are finished. */
export type ReplyPlan = {
  steps: string[]
  done: number
  /** Only for a plan written before starting: waiting for a yes, given it, or not wanted. */
  state?: 'proposed' | 'accepted' | 'dropped'
  /** The steps are those of a procedure of the person: the model ticks them and does not write its own. */
  fromProcedure?: true
}

/**
 * The steps as short lines, empty ones left out.
 *
 * @param value - what should be a list of texts
 * @returns at least two steps, or null: a single step is not a plan
 */
export function planSteps(value: unknown): string[] | null {
  if (!Array.isArray(value)) return null
  const steps = value
    .map((item) => oneLine(item, PLAN_STEP_MAX))
    .filter(Boolean)
    .slice(0, PLAN_STEPS_MAX)
  return steps.length > 1 ? steps : null
}

/**
 * A count of finished steps, kept within the list.
 *
 * @param value - what should be a number, from the model or from disk
 * @param total - how many steps there are
 */
export function doneCount(value: unknown, total: number): number {
  const count = Math.floor(Number(value))
  return count > 0 ? Math.min(count, total) : 0
}

/**
 * A saved plan checked again.
 *
 * @param value - a `plan` field from a backup or from another device
 * @returns the plan, or undefined if it is not one
 */
export function cleanPlan(value: unknown): ReplyPlan | undefined {
  if (!isObject(value)) return undefined
  const steps = planSteps(value.steps)
  if (!steps) return undefined
  const plan: ReplyPlan = {
    steps,
    done: doneCount(value.done, steps.length),
    ...(value.fromProcedure === true ? { fromProcedure: true } : {})
  }
  // A plan coming from outside can no longer be started.
  return value.state ? { ...plan, state: 'dropped' } : plan
}

/**
 * Takes out the lines where a model wrote a plan tool as plain text, such as `passo_fatto(numero=2)`,
 * instead of calling it: the person would read them as part of the answer.
 *
 * @param text - the answer
 * @returns the answer without those lines
 * @example withoutPlanText('Fatto.\npasso_fatto(2)') // 'Fatto.'
 */
export function withoutPlanText(text: string): string {
  return text
    .replace(/^[ \t]*[`*]*(?:passo_fatto|scrivi_piano)\s*\([^\n]*$/gm, '')
    .replace(/\n{3,}/g, '\n\n')
    .trimEnd()
}
