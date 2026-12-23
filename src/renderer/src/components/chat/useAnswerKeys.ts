import { useWindowCommand } from '../common/useWindowCommand'
import { copyText } from './share'
import type { useAnswerView } from './useAnswerView'

/**
 * The keys that work on the last answer: redo it and copy it. They do what its buttons do, and only when
 * its buttons are there, so «Copied» shows on the button too.
 *
 * @param view the answer on screen; any answer but the last one ignores the keys
 */
export function useAnswerKeys(view: ReturnType<typeof useAnswerView>): void {
  const { canRetry, streaming, shown, setCopied, commands } = view
  const last = canRetry && !streaming
  useWindowCommand('retry', last ? () => commands.onRetryLast() : null)
  useWindowCommand('copy-last', last && shown.content ? () => setCopied(copyText(shown.content)) : null)
}
