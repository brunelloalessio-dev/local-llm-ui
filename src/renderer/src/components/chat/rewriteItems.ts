// The ways to redo the last answer, as lines of a menu: the computer has its own chip for them,
// the phone puts them in «More».
import { TRANSLATE_TARGETS } from '../../../../shared/rewrite'
import type { useAnswer } from './answerView'
import type { ChatCommands } from './conversation'
import type { ToolbarItem } from './ToolbarMenu'

/**
 * @param labels the words of the answer
 * @param onRewrite redoes the last answer
 * @returns shorter, longer, simpler and the languages to translate into
 */
export function rewriteItems(
  labels: ReturnType<typeof useAnswer>['labels'],
  onRewrite: ChatCommands['onRewriteLast']
): ToolbarItem[] {
  return [
    { label: labels.shorter, onPick: () => onRewrite('shorter') },
    { label: labels.longer, onPick: () => onRewrite('longer') },
    { label: labels.simpler, onPick: () => onRewrite('simpler') },
    {
      label: labels.translate,
      items: TRANSLATE_TARGETS.map((language) => ({ label: language, onPick: () => onRewrite('translate', language) }))
    }
  ]
}
