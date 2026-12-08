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
  // L'app si chiama Fioca, ma le chat restano nella cartella di sempre.
  const cartella = process.env.LUME_DATI
    ? resolve(process.env.LUME_DATI)
    : join(app.getPath('appData'), app.isPackaged ? 'Lume' : 'Lume Sviluppo')
  mkdirSync(cartella, { recursive: true })
  app.setPath('userData', cartella)
}

export function porta(): number {
  const scelta = Number(process.env.LUME_PORTA)
  if (Number.isInteger(scelta) && scelta > 0 && scelta < 65536) return scelta
  return inProva() ? 8788 : 8787
}

/** Su Windows la cartella Documenti può stare altrove (OneDrive): lo dice il sistema. */
function cartellaDocumenti(): string {
  return process.platform === 'win32' ? app.getPath('documents') : join(app.getPath('home'), 'Documents')
}

export function cartellaQuaderni(): string {
  if (inProva()) return join(app.getPath('userData'), 'quaderni')
  return join(cartellaDocumenti(), 'llm-locale', 'quaderni')
}

/** Dove sta di solito il Python della ricerca web. */
export function pythonDiPartenza(piattaforma = process.platform): string {
  if (piattaforma === 'win32') {
    // Non in Documenti: OneDrive sincronizzerebbe migliaia di file.
    const locale = process.env.LOCALAPPDATA || app.getPath('userData')
    return join(locale, 'Fioca', 'python', 'Scripts', 'python.exe')
  }
  return join(app.getPath('home'), 'Documents', 'llm-locale', '.venv', 'bin', 'python')
}
