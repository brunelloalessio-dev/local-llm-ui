import { useEffect, useRef } from 'react'
import { Languages } from 'lucide-react'
import { FACE_LANGUAGES, languageOf } from '../../../../shared/faceToFace'
import { useLanguage } from '../../language'
import { ChoiceNameContext } from '../common/choiceName'
import { Select } from '../common/Select'
import { FaceField } from './FaceField'
import type { FaceTalk, Side } from './useFaceTalk'

/**
 * Half of the translator, for one of the two people: the language they speak, what was said in it, large, and the
 * field to answer, all in their own language.
 *
 * @param props.side which half
 * @param props.talk what was said, and what says something
 * @returns the half
 */
export function FaceHalf({ side, talk }: { side: Side; talk: FaceTalk }) {
  const words = useLanguage().testi.face
  const language = languageOf(talk.pair[side]) ?? FACE_LANGUAGES[0]
  const end = useRef<HTMLDivElement>(null)
  const last = talk.turns.at(-1)

  // The newest words are the ones being read, across the table too.
  useEffect(() => {
    end.current?.scrollIntoView({ block: 'end' })
  }, [last])

  return (
    <section
      aria-label={words.half(language.name)}
      lang={language.id}
      dir={language.rtl ? 'rtl' : undefined}
      className="flex min-h-0 flex-1 flex-col gap-3 px-4 py-3"
    >
      <div dir="ltr" className="self-start">
        <ChoiceNameContext.Provider value={{ label: words.language, icon: <Languages size={14} aria-hidden="true" /> }}>
          <Select
            value={language.id}
            options={FACE_LANGUAGES.map(({ id, name }): [string, string] => [id, name])}
            onChange={(id) => talk.choose(side, id)}
          />
        </ChoiceNameContext.Provider>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto" aria-live="polite">
        {talk.turns.map((turn) => {
          const shown = turn.texts[side]
          const mine = turn.by === side
          const newest = turn === last
          return (
            <p
              key={turn.id}
              className={`selezionabile break-words pb-3 ${newest ? 'text-2xl leading-snug md:text-4xl' : 'text-base'} ${
                mine || !newest ? 'text-white/70' : 'text-white'
              }`}
            >
              {shown || (!turn.problem && '…')}
              {mine && turn.problem && <span className="block text-sm text-red-300">{turn.problem}</span>}
            </p>
          )
        })}
        <div ref={end} />
      </div>
      <FaceField side={side} talk={talk} />
    </section>
  )
}
