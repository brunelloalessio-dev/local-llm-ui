import { FaceScreen } from '../components/face/FaceScreen'
import { useFaceOpen } from '../components/face/faceStore'

/**
 * The translator for two, when it has been asked for: each opening starts from nothing.
 *
 * @returns the screen, or nothing
 */
export function FaceOverlay() {
  return useFaceOpen() ? <FaceScreen /> : null
}
