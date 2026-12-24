// The answers Fioca puts together by itself, asking the model only to read: what a paper is, what a contract
// says, what a meeting left to do, what
// organising something takes.
import type { StreamResult } from '../ollama'
import { answerBundle } from './bundleStep'
import { answerContract } from './contractStep'
import { answerExercise } from './exerciseStep'
import type { Live } from './live'
import { answerMinutes } from './minutesStep'
import { answerPaper } from './paperStep'

/**
 * Tries each of them.
 *
 * @param live - the reply
 * @returns the first that answers, already on the draft; null when the model has to answer as usual
 */
export const ownAnswer = async (live: Live): Promise<StreamResult | null> =>
  (await answerPaper(live)) ??
  (await answerExercise(live)) ??
  (await answerContract(live)) ??
  (await answerMinutes(live)) ??
  (await answerBundle(live))
