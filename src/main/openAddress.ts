// The address `fioca://chiedi?testo=…`: another app, a Shortcut or a link opens Fioca with a question written.
import { app } from 'electron'
import { ASK_SCHEME, askFromAddress, isQuickAddress } from '../shared/askLink'

/** Where a question goes once the window can take it; empty until the app is ready. */
let deliver: ((text: string) => void) | null = null
/** A question that arrived before the app was ready (the link that launched it). */
let waiting: string | null = null // the address as it came
/** Opens the small window. */
let openQuick: (() => void) | null = null

/**
 * Takes an address handed over by the system or by a second launch.
 *
 * @param address - anything that may be an address of Fioca
 */
function handle(address: unknown): void {
  const quick = isQuickAddress(address)
  const text = quick ? null : askFromAddress(address)
  if (!quick && !text) return
  if (quick && openQuick) openQuick()
  else if (text && deliver) deliver(text)
  else waiting = String(address)
}

/**
 * Whether a second launch is only about the small window.
 *
 * @param argv - the arguments of that launch
 * @returns true when one of them is `fioca://rapida`
 */
export const asksSmallWindow = (argv: string[]): boolean => argv.some(isQuickAddress)

// * On the Mac the address arrives as an event, possibly before the app is ready.
app.on('open-url', (event, address) => {
  event.preventDefault()
  handle(address)
})

/**
 * Starts listening for addresses and hands over the one that launched the app, if any.
 * ! Only the installed app takes the address over: a development copy would steal it from it.
 *
 * @param send - writes the question in the box of the window, never sends it
 * @param quick - opens the small window, for `fioca://rapida`
 */
export function startAddresses(send: (text: string) => void, quick: () => void): void {
  deliver = send
  openQuick = quick
  if (app.isPackaged && !process.env.LUME_DATI) app.setAsDefaultProtocolClient(ASK_SCHEME)
  // On Windows the address is in the arguments, at launch or in the second copy that closes at once.
  for (const argument of process.argv) handle(argument)
  app.on('second-instance', (_event, argv) => argv.forEach(handle))
  if (waiting) handle(waiting)
  waiting = null
}
