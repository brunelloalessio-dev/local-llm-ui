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

/**
 * Reads the news of a file. RSS puts the address inside `link`, Atom in its `href`.
 *
 * ! What is in it is somebody else's text: only titles and addresses of pages come out, as plain text.
 *
 * @param xml - the file
 * @param max - how many at most, from the first
 * @returns the news, empty when it is not such a file
 */
export function feedItems(xml: string, max: number): FeedItem[] {
  const items: FeedItem[] = []
  let item: { title: string; link: string } | null = null
  let inside = ''
  for (const piece of xmlPieces(xml)) {
    if (piece.kind === 'open') {
      if (piece.name === 'item' || piece.name === 'entry') item = { title: '', link: '' }
      else if (item && !inside && (piece.name === 'title' || piece.name === 'link')) {
        inside = piece.name
        const { href, rel } = piece.attributes
        if (piece.name === 'link' && href && (!rel || rel === 'alternate')) item.link ||= href
      }
    } else if (piece.kind === 'close') {
      if (piece.name === inside) inside = ''
      if (!item || (piece.name !== 'item' && piece.name !== 'entry')) continue
      // A title may hold marks of its own («<b>»), written as text.
      const title = oneLine(item.title.replace(/<[^>]*>/g, ' '), NEWS_TITLE_MAX)
      const url = item.link.trim()
      if (title && /^https?:\/\//i.test(url) && URL.canParse(url) && !items.some((one) => one.url === url))
        items.push({ title, url })
      item = null
      inside = ''
      if (items.length >= max) break
    } else if (item && inside === 'title') item.title += piece.text
    else if (item && inside === 'link') item.link += piece.text
  }
  return items
}
