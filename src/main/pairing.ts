/**
 * Pairing another computer of the house: the window of the server shows six figures, the other computer sends them
 * and gets a key of its own. ! One code at a time, two minutes, one use, and a few wrong tries switch it off: there is
 * no room to guess. The codes start only from the window (`pairingWindow.ts`), never from the network.
 */
import { randomInt, timingSafeEqual } from 'node:crypto'
import { DEVICE_NAME_MAX, PAIRING_MS, PAIRING_TRIES } from '../shared/limits'
import { boundedText, oneLine } from '../shared/validate'
import { addDevice } from './deviceKeys'

/** How many figures a code has. */
const FIGURES = 6

/** The code on screen, until when it is good, and how many wrong ones it still stands. */
let open: { code: string; expires: number; left: number } | null = null
let whenOver: () => void = () => undefined
let timer: ReturnType<typeof setTimeout> | undefined

/**
 * Says what to do when a code dies by itself, late or after too many tries: the door must not stay open for it.
 *
 * @param run - shuts the server if nobody else needs it
 */
export function onPairingOver(run: () => void): void {
  whenOver = run
}

/** Calls it a little later: the last refusal still has to leave. */
function overIn(delay: number): void {
  clearTimeout(timer)
  timer = setTimeout(() => {
    if (!pairingOpen()) whenOver()
  }, delay)
  timer.unref()
}

/**
 * Makes a new code, in place of the one before.
 *
 * @param now - the time, in milliseconds
 * @returns the code and until when it is good
 */
export function startPairing(now = Date.now()): { code: string; expires: number } {
  const code = String(randomInt(10 ** FIGURES)).padStart(FIGURES, '0')
  open = { code, expires: now + PAIRING_MS, left: PAIRING_TRIES }
  overIn(PAIRING_MS + 100)
  return { code, expires: open.expires }
}

/** Switches the code off: the person closed the screen. */
export function stopPairing(): void {
  open = null
}

/** Whether a computer can be paired now. */
export function pairingOpen(now = Date.now()): boolean {
  if (open && now > open.expires) open = null
  return open !== null
}

/**
 * Uses a code.
 *
 * @param code - what the other computer sent, not trusted
 * @param name - what that computer calls itself, not trusted
 * @param now - the time, in milliseconds
 * @returns the id and the key of the new computer, or null: whatever is wrong, the answer is the same
 */
export function redeemPairing(code: unknown, name: unknown, now = Date.now()): { id: string; key: string } | null {
  if (!pairingOpen(now) || !open) return null
  const got = Buffer.from(boundedText(code, FIGURES).padEnd(FIGURES))
  const right = got.length === FIGURES && timingSafeEqual(got, Buffer.from(open.code))
  if (!right) {
    open.left -= 1
    if (open.left <= 0) {
      open = null
      overIn(500)
    }
    return null
  }
  open = null
  return addDevice(oneLine(name, DEVICE_NAME_MAX))
}
