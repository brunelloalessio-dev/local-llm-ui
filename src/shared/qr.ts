import qrcode from 'qrcode-generator'
import type { RemoteInfo } from './types'

/** La pagina pubblica, scritta come nei passi. */
export const PAGINA = 'lume-lemon-eight.vercel.app'

export type ChiEntra = 'aperta' | 'codice' | 'nessuno'
export type TipoTelefono = 'iphone' | 'android'

export type Destinazione = {
  /** Quello che il telefono legge. Con il codice è la chiave di casa: non va scritto a schermo. */
  link: string
  /** Quello che si può scrivere sotto il QR: il codice non c'è mai. */
  indirizzo: string
  conCodice: boolean
}

/** Dove porta il QR: lo stesso posto dei passi scritti. Null se non c'è niente da mostrare. */
export function destinazioneQR(chi: ChiEntra, telefono: TipoTelefono, rete: RemoteInfo | null): Destinazione | null {
  // Senza un indirizzo di rete, o con il server fermo, il telefono non arriverebbe da nessuna parte.
  if (chi === 'nessuno' || !rete?.indirizzo || rete.errore) return null
  if (chi === 'codice') return rete.lanLink ? { link: rete.lanLink, indirizzo: rete.indirizzo, conCodice: true } : null
  if (telefono === 'android') return { link: `https://${PAGINA}`, indirizzo: PAGINA, conCodice: false }
  const indirizzo = rete.nome || rete.indirizzo
  return { link: indirizzo, indirizzo, conCodice: false }
}

/** Il margine chiaro che i lettori vogliono attorno, in quadratini. */
export const MARGINE = 4

/** I quadratini scuri come tracciato SVG, in un quadrato di `lato` unità, margine compreso. */
export function disegnoQR(testo: string): { lato: number; tracciato: string } {
  // 0: la misura più piccola che basta. M: regge un po' di riflessi sullo schermo.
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
