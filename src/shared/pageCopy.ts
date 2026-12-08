/**
 * The phone keeps a copy of the page, so it opens even with the computer off.
 * Here: telling when that copy is old and when it can be replaced.
 */

/** The `fetch` function, passed in so that tests can fake it. */
export type Fetcher = (url: string, options: RequestInit) => Promise<Response>

/**
 * Signature of a version of the page. The file names in assets/ change at every version,
 * so they are enough to recognise it.
 *
 * @param html Source of the page.
 * @returns The asset paths, sorted and joined; '' if there are none.
 */
export function signaturesIn(html: string): string {
  return [...html.matchAll(/\/assets\/[^"'?\s]+/g)]
    .map((match) => match[0])
    .sort()
    .join('|')
}

/**
 * Signature of the page the computer serves now. An address that is different every time
 * necessarily reaches the computer, never a kept copy.
 *
 * @returns The signature, or null if the answer is not usable.
 */
export async function remoteSignature(fetcher: Fetcher): Promise<string | null> {
  const response = await fetcher(`/?v=${Date.now()}`, { cache: 'no-store' })
  if (!response.ok) return null
  return signaturesIn(await response.text()) || null
}

/**
 * Puts today's page, the one the icon opens, back into the browser's storage.
 *
 * ! `loadInFrame` is for Safari: a page requested with fetch replaces the kept copy, but the
 * ! icon then does not open it and with the computer off it stays black. It must be
 * ! reloaded as a page.
 *
 * @param fetcher The fetch function.
 * @param loadInFrame Reloads the page in a frame and returns its text.
 * @returns False if the computer does not answer: then nothing must be deleted or reloaded.
 */
export async function refreshCopy(fetcher: Fetcher, loadInFrame?: () => Promise<string>): Promise<boolean> {
  try {
    const remote = await remoteSignature(fetcher)
    if (!remote) return false
    let text: string
    if (loadInFrame) {
      text = await loadInFrame()
    } else {
      const copy = await fetcher('/', { cache: 'reload' })
      if (!copy.ok) return false
      // The body must be read to the end: left halfway, the browser may not keep it.
      text = await copy.text()
    }
    // The comparison rejects an old copy served by a service worker.
    return signaturesIn(text) === remote
  } catch {
    return false
  }
}
