import { TRANSLATE_TARGETS } from '../../../../shared/rewrite'
import { ToolbarMenu } from './ToolbarMenu'
import { useChatCommands } from './conversation'
import { useAnswer } from './answerView'

/**
 * The ways to redo the last answer: shorter, longer, simpler, or translated into a language.
 *
 * @returns one chip with its menu
 */
export function RewriteChips() {
  const { onRewriteLast } = useChatCommands()
  const { labels } = useAnswer()
  return (
    <ToolbarMenu
      label={labels.rewrite}
      items={[
        { label: labels.shorter, onPick: () => onRewriteLast('shorter') },
        { label: labels.longer, onPick: () => onRewriteLast('longer') },
        { label: labels.simpler, onPick: () => onRewriteLast('simpler') },
        {
          label: labels.translate,
          items: TRANSLATE_TARGETS.map((language) => ({
            label: language,
            onPick: () => onRewriteLast('translate', language)
          }))
        }
      ]}
    />
  )
}
