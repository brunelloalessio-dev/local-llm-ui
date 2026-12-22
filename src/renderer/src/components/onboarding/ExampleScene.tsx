import type { Testi } from '../../../../shared/lingue/it'
import { MarkdownView } from '../chat/MarkdownView'
import { useTypedText } from './useTypedText'

/**
 * One question of the example chat with its answer: the words arrive one by one, then Fioca draws the block
 * with the same code as a real answer, and a line says what to try on it.
 *
 * @param props.scene the question, the words, the block and the tip
 * @returns the question and the answer
 */
export function ExampleScene({ scene }: { scene: Testi['example']['scenes'][number] }) {
  const { shown, done } = useTypedText(scene.answer)
  return (
    <div className="space-y-7 pt-5">
      <div className="msg-in flex justify-end">
        <p className="max-w-[88%] rounded-[22px] bg-overlay px-4 py-3 text-base leading-7 md:text-ui">
          {scene.question}
        </p>
      </div>
      <article className="text-base leading-8 md:text-ui">
        <MarkdownView text={shown} streaming={!done} />
        {done && (
          <div className="entra">
            <MarkdownView text={scene.block} />
            <p className="mt-3 text-sm text-white/70">{scene.tip}</p>
          </div>
        )}
      </article>
    </div>
  )
}
