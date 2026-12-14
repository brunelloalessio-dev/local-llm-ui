// Photos sent to a model that cannot see them: on the Mac, Vision reads their text and the model gets that instead.
import { photoTextNote } from '../../shared/visionText'
import type { OllamaMessage, Settings } from '../../shared/types'
import { computerTexts } from '../language'
import { modelSees } from '../modelVision'
import { readPhotoText } from '../visionText'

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
