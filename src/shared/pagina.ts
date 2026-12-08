/**
 * The phone keeps a copy of the page, so it opens even with the computer off.
 * Here: telling when that copy is old and when it can be replaced.
 */

/** The `fetch` function, passed in so that tests can fake it. */
export type Chiedi = (url: string, opzioni: RequestInit) => Promise<Response>

/**
 * Signature of a version of the page. The file names in assets/ change at every version,
 * so they are enough to recognise it.
 *
 * @param html Source of the page.
 * @returns The asset paths, sorted and joined; '' if there are none.
 */
export function firmeDa(html: string): string {
  return [...html.matchAll(/\/assets\/[^"'?\s]+/g)].map((trovata) => trovata[0]).sort().join('|')
}

/**
 * Signature of the page the computer serves now. An address that is different every time
 * necessarily reaches the computer, never a kept copy.
 *
 * @returns The signature, or null if the answer is not usable.
 */
export async function firmaRemota(chiedi: Chiedi): Promise<string | null> {
  const risposta = await chiedi(`/?v=${Date.now()}`, { cache: 'no-store' })
  if (!risposta.ok) return null
  return firmeDa(await risposta.text()) || null
}

/**
 * Puts today's page, the one the icon opens, back into the browser's storage.
 *
 * ! `riquadro` is for Safari: a page requested with fetch replaces the kept copy, but the
 * ! icon then does not open it and with the computer off it stays black. It must be
 * ! reloaded as a page.
 *
 * @param chiedi The fetch function.
 * @param riquadro Reloads the page in a frame and returns its text.
 * @returns False if the computer does not answer: then nothing must be deleted or reloaded.
 */
export async function rinfrescaCopia(chiedi: Chiedi, riquadro?: () => Promise<string>): Promise<boolean> {
  try {
    const remota = await firmaRemota(chiedi)
    if (!remota) return false
    let testo: string
    if (riquadro) {
      testo = await riquadro()
    } else {
      const copia = await chiedi('/', { cache: 'reload' })
      if (!copia.ok) return false
      // The body must be read to the end: left halfway, the browser may not keep it.
      testo = await copia.text()
    }
    // The comparison rejects an old copy served by a service worker.
    return firmeDa(testo) === remota
  } catch {
    return false
  }
}
