import { useState } from 'react'
import { corrected, type BundleAction } from '../../../../shared/bundle'
import { momentOf, momentText, movedTo } from '../../../../shared/eventMoment'
import { BUNDLE_MESSAGE_MAX, EVENT_TITLE_MAX } from '../../../../shared/limits'
import { useLanguage } from '../../language'
import { EventWhen } from './EventWhen'
import type { BundlePicks } from './useBundle'

/**
 * A thing of the card opened to be corrected: the title and the moment, the entries of a list, or the message.
 *
 * @param props.action the thing as it was prepared
 * @param props.index its place on the card
 * @param props.picks where the corrections go
 * @returns the fields
 */
export function BundleEdit({ action, index, picks }: { action: BundleAction; index: number; picks: BundlePicks }) {
  const words = useLanguage().testi.bundle
  const { edits, edit } = picks
  const mine = edits[index] ?? {}
  // Opened again, the row starts from what was corrected before.
  const [moment, setMoment] = useState(() => {
    const now = corrected(action, { index, ...mine }) ?? action
    return now.kind === 'when' ? momentOf(now.proposal) : null
  })
  if (action.kind === 'when' && moment)
    return (
      <div className="mb-1 ml-6 flex flex-wrap gap-2">
        <input
          aria-label={words.title}
          maxLength={EVENT_TITLE_MAX}
          defaultValue={mine.title ?? action.proposal.title}
          onChange={(event) => edit(index, { title: event.target.value })}
          className="field min-w-0 basis-full"
        />
        <EventWhen
          when={{
            proposal: movedTo(action.proposal, moment),
            moment,
            setMoment: (next) => {
              setMoment(next)
              edit(index, { when: momentText(movedTo(action.proposal, next)) })
            }
          }}
        />
      </div>
    )
  const list = action.kind === 'list'
  const start =
    action.kind === 'list' ? (mine.items ?? action.items).join('\n') : action.kind === 'message' ? action.text : ''
  return (
    <textarea
      aria-label={list ? words.items : words.text}
      rows={list ? 6 : 4}
      maxLength={BUNDLE_MESSAGE_MAX}
      defaultValue={mine.text ?? start}
      onChange={({ target }) => edit(index, list ? { items: target.value.split('\n') } : { text: target.value })}
      className="field mb-1 ml-6 w-[calc(100%-1.5rem)]"
    />
  )
}
