import { app } from 'electron'
import { readFileSync, writeFileSync } from 'fs'
import { join } from 'path'
import { inProva } from './percorsi'

/** Le copie di prova non si iscrivono: partirebbero al posto di quella installata. */
export function iscriviAllAvvio(acceso: boolean): void {
  if (inProva()) return
  app.setLoginItemSettings({ openAtLogin: acceso })
}

/**
 * Se l'app ha cambiato posto (da Lume.app a Fioca.app), l'iscrizione punta ancora a quello di prima.
 * Si rifà una volta sola: chi la toglie dalle impostazioni del sistema non se la ritrova.
 */
export function rinnovaAvvio(acceso: boolean): void {
  if (inProva()) return
  const segno = join(app.getPath('userData'), 'avvio.txt')
  const qui = app.getPath('exe')
  try {
    if (readFileSync(segno, 'utf8') === qui) return
  } catch {
    /* la prima volta il segno non c'è */
  }
  try {
    if (acceso) iscriviAllAvvio(true)
    writeFileSync(segno, qui, 'utf8')
  } catch {
    /* si riprova alla prossima apertura */
  }
}
