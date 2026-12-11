import { useEffect, useState } from 'react'
import { useLanguage } from '../../language'

/** Where the «Not now» is remembered, and for how long (three days). */
const SNOOZE_KEY = 'lume-https-dopo'
const SNOOZE_MS = 3 * 24 * 60 * 60 * 1000

/**
 * Asks the computer for its https address and checks that it answers from here.
 * Without Tailscale on the phone it does not, and nothing is offered.
 *
 * @returns the address, or null
 */
async function reachableHttps(): Promise<string | null> {
  if (window.lume || location.protocol !== 'http:') return null
  if (['127.0.0.1', 'localhost', '[::1]'].includes(location.hostname)) return null
  if (Date.now() - Number(localStorage.getItem(SNOOZE_KEY) || 0) < SNOOZE_MS) return null
  try {
    const health = (await (await fetch(`${location.origin}/api/health`)).json()) as { https?: unknown }
    if (typeof health.https !== 'string' || !health.https.startsWith('https://')) return null
    // No-cors is enough to know that it answers: the reply is not read.
    await fetch(`${health.https}/api/health`, { mode: 'no-cors', signal: AbortSignal.timeout(2500) })
    return health.https
  } catch {
    return null
  }
}

/**
 * A bar on the phone page, opened on plain http, saying that the https version exists. The button opens it
 * (from the Home Screen icon it opens in a window of Safari, where «Add to Home Screen» is one tap away).
 * With no props. Never in the desktop window, never on an https page.
 *
 * @returns the bar, or nothing
 */
export function HttpsNotice() {
  const t = useLanguage().testi.telefono
  const [address, setAddress] = useState<string | null>(null)
  useEffect(() => {
    // The computer reads Tailscale on the first question and answers on the second: ask again once.
    const timer = window.setTimeout(() => void reachableHttps().then((found) => found && setAddress(found)), 4000)
    void reachableHttps().then(setAddress)
    return () => window.clearTimeout(timer)
  }, [])
  if (!address) return null
  return (
    <div
      role="status"
      className="fixed inset-x-3 bottom-3 z-50 space-y-2 rounded-2xl border border-white/10 bg-[#1b1712] p-3 text-sm shadow-lg"
    >
      <p className="font-medium">{t.httpsTitolo}</p>
      <p className="text-xs leading-5 text-white/60">{t.httpsTesto}</p>
      <div className="flex gap-2">
        <a
          href={address}
          target="_blank"
          rel="noopener"
          className="rounded-full bg-amber-300 px-4 py-1.5 text-sm font-medium text-black"
        >
          {t.httpsApri}
        </a>
        <button
          type="button"
          className="rounded-full px-4 py-1.5 text-sm text-white/70"
          onClick={() => {
            localStorage.setItem(SNOOZE_KEY, String(Date.now()))
            setAddress(null)
          }}
        >
          {t.httpsDopo}
        </button>
      </div>
    </div>
  )
}
