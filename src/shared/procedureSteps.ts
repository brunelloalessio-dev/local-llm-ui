/**
 * The numbered steps of a procedure, which become the plan the person sees ticked while the
 * answer is written. Pure logic: no Electron, no DOM.
 */
import { planSteps } from './plan'

/** A line that starts a step: «1.», «2)» or «3 -», then the words. */
const STEP_LINE = /^\s*(\d{1,2})\s*[.)-]\s+(\S.*)$/

/**
 * Reads the numbered lines of a procedure as steps.
 * A line that is not numbered goes to the step above it, so a step can run over two lines.
 * Anything before the first number (a title, an intro) is left out.
 *
 * @param text The instructions of the procedure.
 * @returns At least two steps, or null: with fewer there is no plan to show.
 * @example procedureSteps('Intro\n1. Leggi\n2. Scrivi') // ['Leggi', 'Scrivi']
 */
export function procedureSteps(text: string): string[] | null {
  const steps: string[] = []
  let inCode = false
  for (const line of text.split('\n')) {
    // A numbered line inside a code block is part of the code, not a step.
    if (line.trim().startsWith('```')) {
      inCode = !inCode
      continue
    }
    if (inCode) continue
    const match = STEP_LINE.exec(line)
    if (match) steps.push(match[2])
    else if (steps.length && line.trim() && !/^\s*#/.test(line)) steps[steps.length - 1] += ` ${line.trim()}`
  }
  return planSteps(steps)
}
