// Not a test file: how one answer of the tool trial is judged. Logic only, so the tests can check it.
import type { TrialCase } from './cases'

/** The first call of an answer, or none. */
export type FirstCall = { name: string; arguments: unknown } | null

/** How the model did on one question. */
export type Verdict = {
  /** The tool it called first, or null for none. */
  got: string | null
  /** The best tool among those offered, or null when the best is no tool. */
  best: string | null
  outcome: 'right' | 'acceptable' | 'wrong'
  /** Whether the arguments hold what the case asks; null when there is nothing to check. */
  argsOk: boolean | null
}

/**
 * Judges the first call of an answer against what the case expects.
 *
 * @param item - the question and the calls that answer it
 * @param call - the first call of the model, or null
 * @param offered - the names of the tools the model was given
 * @returns the verdict
 * @example grade({ question: '2+2', expect: ['calcola'] }, { name: 'calcola', arguments: {} }, ['calcola']).outcome // 'right'
 */
export function grade(item: TrialCase, call: FirstCall, offered: string[]): Verdict {
  const best = item.expect.find((name) => name === null || offered.includes(name)) ?? null
  const got = call?.name ?? null
  const outcome = got === best ? 'right' : item.expect.includes(got) ? 'acceptable' : 'wrong'
  const argsOk = item.args && call ? item.args.test(JSON.stringify(call.arguments ?? {})) : null
  return { got, best, outcome, argsOk }
}

/**
 * The totals of a run: how many right, acceptable and wrong, and how many calls had the wrong arguments.
 *
 * @param verdicts - one per question
 * @returns the counts
 */
export function totals(verdicts: Verdict[]): Record<Verdict['outcome'] | 'badArgs', number> {
  const count = { right: 0, acceptable: 0, wrong: 0, badArgs: 0 }
  for (const verdict of verdicts) {
    count[verdict.outcome] += 1
    if (verdict.argsOk === false) count.badArgs += 1
  }
  return count
}
