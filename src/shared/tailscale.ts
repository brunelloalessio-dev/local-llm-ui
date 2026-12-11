import { isObject } from './validate'

/**
 * Where Tailscale stands on this computer. Pure logic: the commands that produce the text it
 * reads are run by `main/tailscale.ts`.
 * - `missing`: the program is not installed
 * - `signedOut`: installed, but off or not signed in
 * - `noHttps`: signed in, but HTTPS is not switched on for the account
 * - `ready`: everything is set, Fioca is not shared yet
 * - `on`: Fioca answers at `address`
 */
export type TailscaleKind = 'missing' | 'signedOut' | 'noHttps' | 'ready' | 'on'

/** What the window shows about Tailscale. */
export type TailscaleInfo = {
  kind: TailscaleKind
  /** The https address of this computer (only when `kind` is `on`). */
  address: string
  /** Why the last switch failed: the program's own words, or `timeout` / `busy`. Empty if it did not. */
  error: string
  /** Tailscale Funnel is on for this computer: the address is then open to the whole internet. */
  funnel: boolean
}

/** Who uses port 443 of this computer's Tailscale name. */
export type HttpsUse = { use: 'free' | 'fioca' | 'other'; funnel: boolean }

/** The parts of `tailscale status --json` that matter here. */
export type TailscaleStatus = { running: boolean; dnsName: string; httpsOn: boolean }

/**
 * Reads `tailscale status --json`.
 *
 * @param text the command's output
 * @returns the state, or null if it is not the JSON of a status
 * @example
 * parseStatus('{"BackendState":"Running","Self":{"DNSName":"mac.tail1.ts.net."},"CertDomains":["mac.tail1.ts.net"]}')
 * // { running: true, dnsName: 'mac.tail1.ts.net', httpsOn: true }
 */
export function parseStatus(text: string): TailscaleStatus | null {
  let data: unknown
  try {
    data = JSON.parse(text)
  } catch {
    return null
  }
  if (!isObject(data) || typeof data.BackendState !== 'string') return null
  const self = isObject(data.Self) ? data.Self : {}
  const name = typeof self.DNSName === 'string' ? self.DNSName.replace(/\.$/, '').toLowerCase() : ''
  const domains = Array.isArray(data.CertDomains) ? data.CertDomains : []
  return { running: data.BackendState === 'Running', dnsName: name, httpsOn: domains.length > 0 }
}

/**
 * Reads `tailscale serve status --json`: who has port 443, and whether Funnel is on there.
 *
 * @param text the command's output
 * @param port the port Fioca listens on
 * @returns `free` when nothing is shared on 443, `fioca` when only Fioca is, `other` when something else is
 */
export function httpsUse(text: string, port: number): HttpsUse {
  let data: unknown
  try {
    data = JSON.parse(text)
  } catch {
    return { use: 'free', funnel: false }
  }
  if (!isObject(data)) return { use: 'free', funnel: false }
  const sites = isObject(data.Web) ? Object.entries(data.Web).filter(([key]) => key.endsWith(':443')) : []
  const tcp = isObject(data.TCP) && isObject(data.TCP['443'])
  const mine = new RegExp(`^https?://(127\\.0\\.0\\.1|localhost):${port}(/|$)`)
  let others = tcp && sites.length === 0
  for (const [, site] of sites) {
    const handlers = isObject(site) && isObject(site.Handlers) ? Object.values(site.Handlers) : []
    if (!handlers.every((item) => isObject(item) && mine.test(String(item.Proxy)))) others = true
  }
  const funnel =
    isObject(data.AllowFunnel) &&
    Object.entries(data.AllowFunnel).some(([key, on]) => key.endsWith(':443') && on === true)
  if (others) return { use: 'other', funnel }
  return { use: sites.length ? 'fioca' : 'free', funnel }
}

/**
 * Puts the states together.
 *
 * @param status the status, or null when the program is missing or answered nothing useful
 * @param serving who uses port 443 of this computer's name
 * @returns what to show; `error` is left empty. Something else on 443 reads as `ready`: the switch then refuses.
 */
export function tailscaleInfo(status: TailscaleStatus | null, serving: HttpsUse): TailscaleInfo {
  const base = { address: '', error: '', funnel: false }
  if (!status || !status.running || !status.dnsName) return { ...base, kind: 'signedOut' }
  if (!status.httpsOn) return { ...base, kind: 'noHttps' }
  if (serving.use === 'fioca')
    return { ...base, kind: 'on', address: `https://${status.dnsName}`, funnel: serving.funnel }
  return { ...base, kind: 'ready' }
}
