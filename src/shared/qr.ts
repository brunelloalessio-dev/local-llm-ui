import qrcode from 'qrcode-generator'
import type { RemoteInfo } from './types'

/** The public page, written as in the steps shown to the user. */
export const PAGE_HOST = 'lume-lemon-eight.vercel.app'

/** Who may get in: anyone at home, only with the code, or nobody else. */
export type WhoCanEnter = 'aperta' | 'codice' | 'nessuno'
/** The kind of phone the steps are for. */
export type PhoneKind = 'iphone' | 'android'

/** What the QR carries and what is written under it. */
export type QrTarget = {
  /** What the phone reads. ! With the code it is the house key: it must not be written on screen. */
  link: string
  /** What can be written under the QR: the code is never there. */
  indirizzo: string
  /** The link includes the access code. */
  conCodice: boolean
}

/**
 * Where the QR leads: the same place as the written steps.
 *
 * @param access Who may get in.
 * @param phone iPhone or Android.
 * @param network Network information from the computer.
 * @returns The destination, or null if there is nothing to show.
 */
export function qrTarget(access: WhoCanEnter, phone: PhoneKind, network: RemoteInfo | null): QrTarget | null {
  // Without a network address, or with the server stopped, the phone would get nowhere.
  if (access === 'nessuno' || !network?.indirizzo || network.errore) return null
  if (access === 'codice')
    return network.lanLink ? { link: network.lanLink, indirizzo: network.indirizzo, conCodice: true } : null
  if (phone === 'android') return { link: `https://${PAGE_HOST}`, indirizzo: PAGE_HOST, conCodice: false }
  const address = network.nome || network.indirizzo
  return { link: address, indirizzo: address, conCodice: false }
}

/** The light margin readers want around the code, in modules. */
export const QR_MARGIN = 4

/**
 * The dark modules as an SVG path.
 *
 * @param text What the QR contains.
 * @returns `lato`, the side of the square margin included, and `tracciato`, the path.
 */
export function qrDrawing(text: string): { lato: number; tracciato: string } {
  // 0: the smallest size that fits. M: copes with some glare on the screen.
  const qr = qrcode(0, 'M')
  qr.addData(text)
  qr.make()
  const size = qr.getModuleCount()
  let path = ''
  for (let row = 0; row < size; row++) {
    for (let column = 0; column < size; column++) {
      if (qr.isDark(row, column)) path += `M${column + QR_MARGIN} ${row + QR_MARGIN}h1v1h-1z`
    }
  }
  return { lato: size + QR_MARGIN * 2, tracciato: path }
}
