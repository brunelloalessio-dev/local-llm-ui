import { TRANSLATE_TARGETS } from '../../../../shared/rewrite'
import { CHIP, ToolbarMenu } from './ToolbarMenu'
import { useChatCommands } from './conversation'
import { useAnswer } from './answerView'

/**
 * The ways to redo the last answer: shorter, longer, simpler, or translated into a language.
 *
 * @returns the chips and the translation menu
 */
export function RewriteChips() {
  const { onRewriteLast } = useChatCommands()
  const { labels } = useAnswer()
  return (
    <>
      <button type="button" className={CHIP} onClick={() => onRewriteLast('shorter')}>
        {labels.shorter}
      </button>
      <button type="button" className={CHIP} onClick={() => onRewriteLast('longer')}>
        {labels.longer}
      </button>
      <button type="button" className={CHIP} onClick={() => onRewriteLast('simpler')}>
        {labels.simpler}
      </button>
      <ToolbarMenu
        label={labels.translate}
        title={labels.translateInto}
        items={TRANSLATE_TARGETS.map((language) => ({
          label: language,
          onPick: () => onRewriteLast('translate', language)
        }))}
      />
    </>
  )
}
