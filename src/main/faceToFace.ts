/**
 * The translator for two: one sentence at a time, asked to the usual model. ! Nothing is written anywhere: no chat, no
 * history. And only with a model that stays here: someone else is speaking, who has not chosen where the words go.
 */
import { cleanTranslation, facePrompt, languageOf, type FaceResult } from '../shared/faceToFace'
import { FACE_TEXT_MAX } from '../shared/limits'
import { isText } from '../shared/validate'
import { replyInProgress } from './chat'
import { externalDestination } from './computerFiles'
import { askOnce } from './ollama'
import { getSettings } from './store'

/** How long a sentence may take: the first one also waits for the model to load. */
const FACE_TIMEOUT_MS = 120_000

/**
 * Translates a sentence.
 *
 * @param text - the sentence, not trusted
 * @param from - the id of its language, not trusted
 * @param to - the id of the other one, not trusted
 * @returns the translation, or why there is none
 */
export async function translateLine(text: unknown, from: unknown, to: unknown): Promise<FaceResult> {
  const [source, target] = [languageOf(from), languageOf(to)]
  if (!isText(text) || !text.trim() || text.length > FACE_TEXT_MAX || !source || !target || source === target)
    return { ok: false, reason: 'failed' }
  const settings = getSettings()
  if (await externalDestination(settings.defaultModel)) return { ok: false, reason: 'online' }
  if (replyInProgress()) return { ok: false, reason: 'busy' }
  const signal = AbortSignal.timeout(FACE_TIMEOUT_MS)
  const prompt = facePrompt(source.id, target.id)
  const raw = await askOnce(settings, settings.defaultModel, prompt, text.trim(), signal).catch(() => '')
  const translated = cleanTranslation(raw, text)
  return translated ? { ok: true, text: translated } : { ok: false, reason: 'failed' }
}
