// «Aiutami, ma non dirmelo» with the exercise written in the message: the same card as for a photographed one. The model
// reads it and writes the hints, the program works out the result. No tool is added.
import { photosOf } from '../../shared/attachments'
import {
  copiedRight,
  EXERCISE_SECRET,
  EXERCISE_SYSTEM,
  exerciseForModel,
  exerciseRead,
  writtenExercise
} from '../../shared/exercise'
import { PAPER_TIMEOUT_MS, SOLVE_TEXT_MAX } from '../../shared/limits'
import { objectIn, PAPER_QUESTIONS } from '../../shared/paper'
import { boundedText } from '../../shared/validate'
import { computerTexts } from '../language'
import { askOnce, type StreamResult } from '../ollama'
import { cardsOfBefore } from '../storage/cardsTakenBack'
import type { Live } from './live'

/**
 * Draws the card of an exercise, when the message holds one and asks for help without the result.
 *
 * @param live - the reply
 * @returns the answer, already on the draft; null when the model has to answer as usual
 */
export async function answerExercise(live: Live): Promise<StreamResult | null> {
  const { request, conversation, documents, userTurn, draft, settings, controller, emit } = live
  // ! The Coding chats have the same mode: «a hint why test 12 fails» is for the model.
  if (conversation.repoId) return null
  if (!settings || request.mode !== 'chat' || request.unattended || conversation.automatic || request.telegram)
    return null
  // A photo has its own way, and an attached document is read as always.
  if (userTurn.images?.length || documents.length || request.procedureId || request.writingId || live.planOnly)
    return null
  const written = writtenExercise(request.text)
  if (!written) return null
  if (request.rewrite) {
    // ! «Più corto» is for the words: the card stays, and so does its secret.
    const before = cardsOfBefore(conversation.id, request.text, photosOf(request)[0]).exercise
    if (before) {
      draft.exercise = before
      userTurn.content += `\n\n${EXERCISE_SECRET}`
    }
    return null
  }
  const words = computerTexts()
  emit({ type: 'activity', conversationId: conversation.id, text: words.activity.hints })
  const { user, schema } = PAPER_QUESTIONS.exercise
  const raw = await askOnce(
    settings,
    request.model,
    EXERCISE_SYSTEM,
    `${user}\n\nEsercizio:\n${written}`,
    AbortSignal.any([controller.signal, AbortSignal.timeout(PAPER_TIMEOUT_MS)]),
    schema
  ).catch(() => '')
  const data = objectIn(raw)
  const exercise = controller.signal.aborted ? null : exerciseRead(data, words.paper.exercise.start)
  if (!exercise) return null
  // Only an equation or a system is copied as it is: a problem in words may need numbers of its own (100, 60).
  const copied = data?.tipo === 'equazione' || data?.tipo === 'sistema'
  if (copied && !copiedRight(boundedText(data?.espressione, SOLVE_TEXT_MAX), written)) return null
  // Copied by the program, not by the model: a figure read wrong would give the hints of another exercise.
  draft.exercise = { ...exercise, text: written }
  draft.content = words.paper.answer.exercise
  return { content: exerciseForModel(draft.exercise), thinking: '', toolCalls: [] }
}
