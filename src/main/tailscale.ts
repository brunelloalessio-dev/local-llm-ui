import { ipcMain } from 'electron'
import { execFile } from 'child_process'
import { existsSync } from 'fs'
import { httpsUse, parseStatus, tailscaleInfo, type HttpsUse, type TailscaleInfo } from '../shared/tailscale'
import { getSettings } from './store'
import { serverPort } from './paths'

/** Where the program lives when it is not in the PATH. */
const KNOWN_PATHS = [
  '/Applications/Tailscale.app/Contents/MacOS/Tailscale',
  'C:\\Program Files\\Tailscale\\tailscale.exe',
  'C:\\Program Files (x86)\\Tailscale\\tailscale.exe'
]

/**
 * Runs the Tailscale program with fixed arguments (no shell, so nothing can be injected).
 *
 * @param args the arguments
 * @returns the output, why it failed (`timeout` if it waited too long, as it does when Serve still has to be allowed on the account), and whether the program is missing
 */
function run(args: string[]): Promise<{ out: string; failure: string; missing: boolean }> {
  const known = KNOWN_PATHS.find((path) => existsSync(path))
  return new Promise((resolve) => {
    execFile(known ?? 'tailscale', args, { timeout: 20_000 }, (error, stdout, stderr) => {
      const missing = Boolean(error && (error as NodeJS.ErrnoException).code === 'ENOENT')
      // The link that allows Serve on the account is printed on stdout while the command waits.
      const said = `${String(stderr)}\n${String(stdout)}`.trim() || (error?.message ?? '')
      const failure = !error ? '' : error.killed ? `timeout ${said}`.trim().slice(0, 300) : said.slice(0, 300)
      resolve({ out: String(stdout), failure, missing })
    })
  })
}

/**
 * Who uses port 443 of this computer's Tailscale name.
 *
 * @returns the answer of `serve status`
 */
async function serving(): Promise<HttpsUse> {
  return httpsUse((await run(['serve', 'status', '--json'])).out, serverPort())
}

/**
 * Reads where Tailscale stands: installed, signed in, HTTPS allowed, and whether Fioca is shared.
 *
 * @param error the reason the last switch failed, kept for the window to show
 * @returns what the window shows
 */
export async function tailscaleState(error = ''): Promise<TailscaleInfo> {
  const status = await run(['status', '--json'])
  if (status.missing) return { kind: 'missing', address: '', error, funnel: false }
  return { ...tailscaleInfo(parseStatus(status.out), await serving()), error }
}

/**
 * Shares Fioca over https on the Tailscale name of this computer, or stops sharing it.
 * `serve` is Tailscale's own reverse proxy: Fioca keeps listening where it did.
 * Port 443 may hold something else of the person's: then nothing is changed, and `busy` says so.
 * Nothing is shared when «Solo su questo computer» is on.
 *
 * @param on true to share, false to stop
 * @returns the state afterwards, with the reason if it failed
 */
export async function setTailscale(on: unknown): Promise<TailscaleInfo> {
  if (typeof on !== 'boolean') return tailscaleState()
  const use = (await serving()).use
  if (on && (getSettings().soloMac || use === 'other')) return tailscaleState(getSettings().soloMac ? 'local' : 'busy')
  if (!on && use !== 'fioca') return tailscaleState(use === 'other' ? 'busy' : '')
  const args = on
    ? ['serve', '--bg', '--https=443', `http://127.0.0.1:${serverPort()}`]
    : ['serve', '--https=443', 'off']
  return tailscaleState((await run(args)).failure)
}

// Self-registering, like `macService.ts`: the window asks, nothing else does. Never in `operations.ts`:
// a phone must not be able to change how the computer is shared.
ipcMain.handle('tailscale:state', () => tailscaleState())
ipcMain.handle('tailscale:set', (_event, on: unknown) => setTailscale(on))
