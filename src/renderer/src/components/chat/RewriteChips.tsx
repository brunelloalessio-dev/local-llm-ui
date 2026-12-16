import { ToolbarMenu } from './ToolbarMenu'
import { useChatCommands } from './conversation'
import { useAnswer } from './answerView'
import { rewriteItems } from './rewriteItems'

/**
 * The ways to redo the last answer: shorter, longer, simpler, or translated into a language.
 *
 * @returns one chip with its menu
 */
export function RewriteChips() {
  const { onRewriteLast } = useChatCommands()
  const { labels } = useAnswer()
  return <ToolbarMenu label={labels.rewrite} items={rewriteItems(labels, onRewriteLast)} />
}
