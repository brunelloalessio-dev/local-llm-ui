import qrcode from 'qrcode-generator'
import type { RemoteInfo } from './types'

/** The public page, written as in the steps shown to the user. */
export const PAGINA = 'lume-lemon-eight.vercel.app'

/** Who may get in: anyone at home, only with the code, or nobody else. */
export type ChiEntra = 'aperta' | 'codice' | 'nessuno'
/** The kind of phone the steps are for. */
export type TipoTelefono = 'iphone' | 'android'

/** What the QR carries and what is written under it. */
export type Destinazione = {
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
 * @param chi Who may get in.
 * @param telefono iPhone or Android.
 * @param rete Network information from the computer.
 * @returns The destination, or null if there is nothing to show.
 */
export function destinazioneQR(chi: ChiEntra, telefono: TipoTelefono, rete: RemoteInfo | null): Destinazione | null {
  // Without a network address, or with the server stopped, the phone would get nowhere.
  if (chi === 'nessuno' || !rete?.indirizzo || rete.errore) return null
  if (chi === 'codice') return rete.lanLink ? { link: rete.lanLink, indirizzo: rete.indirizzo, conCodice: true } : null
  if (telefono === 'android') return { link: `https://${PAGINA}`, indirizzo: PAGINA, conCodice: false }
  const indirizzo = rete.nome || rete.indirizzo
  return { link: indirizzo, indirizzo, conCodice: false }
}

/** The light margin readers want around the code, in modules. */
export const MARGINE = 4

/**
 * The dark modules as an SVG path.
 *
 * @param testo What the QR contains.
 * @returns `lato`, the side of the square margin included, and `tracciato`, the path.
 */
export function disegnoQR(testo: string): { lato: number; tracciato: string } {
  // 0: the smallest size that fits. M: copes with some glare on the screen.
  const qr = qrcode(0, 'M')
  qr.addData(testo)
  qr.make()
  const quanti = qr.getModuleCount()
  let tracciato = ''
  for (let riga = 0; riga < quanti; riga++) {
    for (let colonna = 0; colonna < quanti; colonna++) {
      if (qr.isDark(riga, colonna)) tracciato += `M${colonna + MARGINE} ${riga + MARGINE}h1v1h-1z`
    }
  }
  return { lato: quanti + MARGINE * 2, tracciato }
}
