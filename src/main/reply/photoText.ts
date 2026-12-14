// Photos sent to a model that cannot see them: on the Mac, Vision reads their text and the model gets that instead.
import { modelSeesImages, photoTextNote } from '../../shared/visionText'
import type { OllamaMessage, Settings } from '../../shared/types'
import { computerTexts } from '../language'
import { readPhotoText } from '../visionText'

/** What Ollama said about each model, for the life of the app: a model does not learn to see. */
const sees = new Map<string, boolean | null>()

/**
 * Asks Ollama whether a model sees pictures. Only for Ollama: an OpenAI-format server does not say.
 *
 * @param settings - where the server is
 * @param model - the model of the reply
 * @returns true, false, or null when it cannot be known
 */
async function modelSees(settings: Settings, model: string): Promise<boolean | null> {
  if (settings.provider === 'openai') return null
  if (sees.has(model)) return sees.get(model) ?? null
  try {
    const root = settings.ollamaUrl.replace(/\/+$/, '')
    const response = await fetch(`${root}/api/show`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ model }),
      signal: AbortSignal.timeout(3000)
    })
    const answer = response.ok ? modelSeesImages(await response.json()) : null
    if (answer !== null) sees.set(model, answer)
    return answer
  } catch {
    return null
  }
}

/**
 * Replaces the photos of the message with their text when the model does not see pictures.
 * Nothing changes on Windows (no Vision), when the model sees, or when it cannot be known.
 *
 * @param settings - the settings of the reply
 * @param model - the model of the reply
 * @param turn - the message going to the model, changed in place
 * @param onActivity - tells the screen what is happening
 * @returns true if the photos were turned into text
 */
export async function photosAsText(
  settings: Settings,
  model: string,
  turn: OllamaMessage,
  onActivity: (text: string) => void
): Promise<boolean> {
  if (!turn.images?.length || process.platform !== 'darwin') return false
  if ((await modelSees(settings, model)) !== false) return false
  onActivity(computerTexts().activity.readingPhotoText)
  const texts = await readPhotoText(turn.images)
  if (!texts) return false
  turn.content += photoTextNote(texts)
  delete turn.images
  return true
}
