import { app } from 'electron'
import { mkdirSync } from 'fs'
import { join, resolve } from 'path'

/**
 * La copia di sviluppo e le prove non toccano le chat dell'app installata:
 * hanno una cartella dati, una porta e dei quaderni propri.
 * LUME_DATI sceglie la cartella, LUME_PORTA la porta.
 */
export function inProva(): boolean {
  return !app.isPackaged || Boolean(process.env.LUME_DATI)
}

/** Va chiamata prima di leggere qualsiasi percorso di userData. */
export function preparaPercorsi(): void {
  if (!inProva()) return
  const cartella = process.env.LUME_DATI
    ? resolve(process.env.LUME_DATI)
    : join(app.getPath('appData'), 'Lume Sviluppo')
  mkdirSync(cartella, { recursive: true })
  app.setPath('userData', cartella)
}

export function porta(): number {
  const scelta = Number(process.env.LUME_PORTA)
  if (Number.isInteger(scelta) && scelta > 0 && scelta < 65536) return scelta
  return inProva() ? 8788 : 8787
}

export function cartellaQuaderni(): string {
  if (inProva()) return join(app.getPath('userData'), 'quaderni')
  return join(app.getPath('home'), 'Documents', 'llm-locale', 'quaderni')
}
