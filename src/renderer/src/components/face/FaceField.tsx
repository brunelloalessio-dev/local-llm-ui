import { useState } from 'react'
import { ArrowUp } from 'lucide-react'
import { FACE_LANGUAGES, languageOf } from '../../../../shared/faceToFace'
import { FACE_TEXT_MAX } from '../../../../shared/limits'
import { Hint } from '../common/Hint'
import type { FaceTalk, Side } from './useFaceTalk'

/**
 * The field one of the two people writes in, with its words in their language. Enter says it.
 *
 * @param props.side which half
 * @param props.talk what says something
 * @returns the field and its button
 */
export function FaceField({ side, talk }: { side: Side; talk: FaceTalk }) {
  const language = languageOf(talk.pair[side]) ?? FACE_LANGUAGES[0]
  const [text, setText] = useState('')

  /** Says what is in the field; when it cannot be translated it stays there, to try again. */
  async function send() {
    const said = text.trim()
    if (!said || talk.busy) return
    setText('')
    if (!(await talk.say(side, said))) setText((now) => now || said)
  }

  return (
    <form
      className="flex items-end gap-2"
      onSubmit={(event) => {
        event.preventDefault()
        void send()
      }}
    >
      <textarea
        rows={1}
        maxLength={FACE_TEXT_MAX}
        value={text}
        placeholder={language.placeholder}
        aria-label={language.placeholder}
        onChange={(event) => setText(event.target.value)}
        onKeyDown={(event) => {
          if (event.key !== 'Enter' || event.shiftKey || event.nativeEvent.isComposing) return
          event.preventDefault()
          void send()
        }}
        className="field min-w-0 flex-1 resize-none text-base"
      />
      <Hint text={language.send}>
        <button
          type="submit"
          aria-label={language.send}
          disabled={talk.busy || !text.trim()}
          className="tono grid size-11 shrink-0 place-items-center rounded-full disabled:opacity-40 md:size-9"
        >
          <ArrowUp size={18} />
        </button>
      </Hint>
    </form>
  )
}
