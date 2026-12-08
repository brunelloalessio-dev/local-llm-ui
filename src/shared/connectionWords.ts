// The page recognises some errors by their words: this is the one place that knows which.
import { LINGUE, TESTI } from './lingue/index'

/**
 * True if an error says the computer cannot be reached, in any language. An older computer
 * also says «si è interrotta».
 *
 * @param message The error as it arrived.
 * @example saysUnreachable('Non raggiungo il computer.') // true
 */
export function saysUnreachable(message: string): boolean {
  return (
    LINGUE.some((language) => message.includes(TESTI[language].errors.unreachable)) ||
    message.includes('si è interrotta')
  )
}
