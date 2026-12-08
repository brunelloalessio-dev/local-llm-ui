import { app } from 'electron'
import { readFileSync, writeFileSync } from 'fs'
import { join } from 'path'
import { inProva } from './percorsi'

/**
 * Turns opening at login on or off. Test copies never register: they would start instead of
 * the installed one.
 *
 * @param acceso - whether to open at login
 */
export function iscriviAllAvvio(acceso: boolean): void {
  if (inProva()) return
  app.setLoginItemSettings({ openAtLogin: acceso })
}

/**
 * If the app moved (from Lume.app to Fioca.app), the login entry still points to the old
 * place. It is redone only once: whoever removes it from the system settings does not get
 * it back.
 *
 * @param acceso - the current setting
 */
export function rinnovaAvvio(acceso: boolean): void {
  if (inProva()) return
  const segno = join(app.getPath('userData'), 'avvio.txt')
  const qui = app.getPath('exe')
  try {
    if (readFileSync(segno, 'utf8') === qui) return
  } catch {
    /* the first time there is no marker */
  }
  try {
    if (acceso) iscriviAllAvvio(true)
    writeFileSync(segno, qui, 'utf8')
  } catch {
    /* retried at the next launch */
  }
}
