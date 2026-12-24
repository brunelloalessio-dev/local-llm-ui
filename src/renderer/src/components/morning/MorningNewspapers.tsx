import { useState } from 'react'
import { X } from 'lucide-react'
import { NEWS_FEED_URL_MAX, NEWS_FEEDS_MAX } from '../../../../shared/limits'
import { feedAddress, feedsToRead, NEWSPAPERS, usualFeeds } from '../../../../shared/newsFeeds'
import { useLanguage } from '../../language'
import { Hint } from '../common/Hint'

/**
 * Which newspapers the news of the morning come from: the ready ones to tick, and an address of one's own.
 *
 * @param props.chosen from the settings; empty until someone chooses
 * @param props.onChange saves the new list; empty when the last one is taken away
 * @returns the ticks and the field
 */
export function MorningNewspapers({ chosen, onChange }: { chosen: string[]; onChange: (feeds: string[]) => void }) {
  const { lingua, testi } = useLanguage()
  const words = testi.morning
  const [typed, setTyped] = useState('')
  const [wrong, setWrong] = useState(false)
  const feeds = chosen.length ? chosen : usualFeeds(lingua)
  const own = feeds.filter((one) => !NEWSPAPERS.some(({ id }) => id === one))
  const full = feeds.length >= NEWS_FEEDS_MAX

  /** Adds the address that was typed. */
  function add() {
    const address = feedAddress(typed)
    setWrong(!address)
    if (!address) return
    setTyped('')
    if (!feeds.includes(address)) onChange([...feeds, address])
  }
  return (
    <fieldset className="space-y-1">
      <legend className="text-xs text-white/70">{words.newsFrom}</legend>
      {NEWSPAPERS.map(({ id, name }) => (
        <label key={id} className="flex min-h-9 cursor-pointer items-center gap-2">
          <input
            type="checkbox"
            className="size-4 accent-cream"
            checked={feeds.includes(id)}
            disabled={full && !feeds.includes(id)}
            onChange={(event) => onChange(event.target.checked ? [...feeds, id] : feeds.filter((one) => one !== id))}
          />
          {name}
        </label>
      ))}
      {own
        .flatMap((url) => feedsToRead([url], lingua))
        .map(({ name, url }) => (
          <p key={url} className="flex items-center gap-2">
            <span className="min-w-0 flex-1 truncate">{name}</span>
            <Hint text={words.newsRemove(name)}>
              <button
                type="button"
                aria-label={words.newsRemove(name)}
                className="btn btn-ghost btn-icon"
                onClick={() => onChange(feeds.filter((one) => one !== url))}
              >
                <X size={16} strokeWidth={1.75} />
              </button>
            </Hint>
          </p>
        ))}
      {!full && (
        <div className="flex gap-2 pt-1">
          <input
            value={typed}
            maxLength={NEWS_FEED_URL_MAX}
            aria-label={words.newsOther}
            placeholder={words.newsOther}
            onChange={(event) => {
              setTyped(event.target.value)
              setWrong(false)
            }}
            onKeyDown={(event) => event.key === 'Enter' && add()}
            className="field min-w-0 flex-1"
          />
          <button type="button" className="btn btn-outline" disabled={!typed.trim()} onClick={add}>
            {words.newsAdd}
          </button>
        </div>
      )}
      {wrong && (
        <p role="alert" className="text-xs text-red-300">
          {words.newsWrong}
        </p>
      )}
    </fieldset>
  )
}
