/**
 * The newspapers of the morning sheet (proposal A of 24/12/2026): a few chosen ones, read from the file each of them
 * publishes for this (RSS or Atom), instead of a search engine. Logic only.
 */
import { NEWS_FEED_URL_MAX, NEWS_FEEDS_MAX, NEWS_TITLE_MAX } from './limits'
import { xmlPieces } from './office/xml'
import { boundedText, isText, oneLine } from './validate'

/** The ones ready to tick. ! The ids are saved in the settings. Those that refuse programs are not here. */
export const NEWSPAPERS = [
  { id: 'ansa', name: 'ANSA', url: 'https://www.ansa.it/sito/notizie/topnews/topnews_rss.xml' },
  { id: 'rainews', name: 'Rai News', url: 'https://www.rainews.it/rss/tutti' },
  { id: 'agi', name: 'AGI', url: 'https://www.agi.it/cronaca/rss' },
  { id: 'internazionale', name: 'Internazionale', url: 'https://www.internazionale.it/sitemaps/rss.xml' },
  { id: 'bbc', name: 'BBC News', url: 'https://feeds.bbci.co.uk/news/rss.xml' }
] as const

/** A newspaper to read. */
export type NewsFeed = { name: string; url: string }

/** The host of an address, as one says it. @example hostOf('https://www.ilsito.it/rss') // 'ilsito.it' */
const hostOf = (url: string): string => new URL(url).hostname.replace(/^www\./, '')

/**
 * An address of a newspaper written by hand.
 *
 * @param value - what was typed
 * @returns the address, or empty when it is not one of a page
 * @example feedAddress(' ilsito.it/rss ') // 'https://ilsito.it/rss'
 */
export function feedAddress(value: unknown): string {
  const typed = boundedText(value, NEWS_FEED_URL_MAX).trim()
  const whole = /^[a-z][a-z\d+.-]*:/i.test(typed) ? typed : `https://${typed}`
  if (!typed || /\s/.test(typed) || !URL.canParse(whole)) return ''
  const { protocol, hostname, username } = new URL(whole)
  return /^https?:$/.test(protocol) && hostname.includes('.') && !username ? whole : ''
}

/**
 * Checks the chosen newspapers.
 *
 * @param value - what was saved or sent
 * @returns ids of `NEWSPAPERS` and addresses, each once
 */
export function newsFeedsFrom(value: unknown): string[] {
  const chosen = (Array.isArray(value) ? value : [])
    .filter(isText)
    .map((one) => (NEWSPAPERS.some(({ id }) => id === one) ? one : feedAddress(one)))
  return [...new Set(chosen.filter(Boolean))].slice(0, NEWS_FEEDS_MAX)
}

/** Which ones are ticked before anyone chooses: those in the language of the screen. */
export const usualFeeds = (language: string): string[] => (language === 'it' ? ['ansa', 'rainews'] : ['bbc'])

/**
 * The newspapers to read.
 *
 * @param chosen - from the settings; empty until someone chooses
 * @param language - of the screen
 * @returns name and address of each
 */
export const feedsToRead = (chosen: string[], language: string): NewsFeed[] =>
  (chosen.length ? chosen : usualFeeds(language)).map(
    (one) => NEWSPAPERS.find(({ id }) => id === one) ?? { name: hostOf(one), url: one }
  )

/** A piece of news: the title and its page. */
export type FeedItem = { title: string; url: string }

/** The entities a newspaper leaves inside a title already read once: «L&#8217;Italia», «Q&amp;A». */
const plainTitle = (title: string): string => {
  // ! Cut first: a title of a million «<» would keep the computer busy.
  const [text] = [...xmlPieces(title.slice(0, NEWS_TITLE_MAX * 8).replace(/<[^>]*>/g, ' '))].flatMap((piece) =>
    piece.kind === 'text' ? [piece.text] : []
  )
  return oneLine(text ?? '', NEWS_TITLE_MAX)
}

/** One piece of news while it is read. `depth` counts the tags open inside it, `inside` is the field being read. */
type Reading = { title: string; link: string; depth: number; inside: '' | 'title' | 'link' }

/**
 * Reads the news of a file. RSS puts the address inside `link`, Atom in its `href`.
 *
 * ! Only the fields of the news itself: a picture, a source or a podcast inside it have a title and a link of their own.
 * ! What is in it is somebody else's text: only titles and addresses of pages come out, as plain text.
 *
 * @param xml - the file
 * @param max - how many at most, from the first
 * @param from - the address of the file, for the links that do not repeat the site
 * @returns the news, empty when it is not such a file
 */
export function feedItems(xml: string, max: number, from?: string): FeedItem[] {
  const items: FeedItem[] = []
  let item: Reading | null = null
  for (const piece of xmlPieces(xml)) {
    if (piece.kind === 'text') {
      if (item?.inside) item[item.inside] += piece.text
    } else if (piece.kind === 'open') {
      const { name, attributes } = piece
      if (!item) {
        if (name === 'item' || name === 'entry') item = { title: '', link: '', depth: 0, inside: '' }
        continue
      }
      item.depth += 1
      if (item.depth > 1 || (name !== 'title' && name !== 'link') || item[name].trim()) continue
      const { href, rel } = attributes
      if (name === 'link' && href) {
        if (!rel || rel === 'alternate') item.link = href
      } else item.inside = name
    } else if (item && item.depth > 0) {
      item.depth -= 1
      if (item.depth === 0) item.inside = ''
    } else if (item) {
      const [title, link] = [plainTitle(item.title), item.link.trim()]
      const url = link && URL.canParse(link, from) ? new URL(link, from).href : ''
      if (title && /^https?:\/\//i.test(url) && !items.some((one) => one.url === url)) items.push({ title, url })
      item = null
      if (items.length >= max) break
    }
  }
  return items
}
