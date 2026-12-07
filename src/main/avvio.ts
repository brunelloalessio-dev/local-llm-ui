import { app } from 'electron'
import { inProva } from './percorsi'

/** Le copie di prova non si iscrivono: partirebbero al posto di quella installata. */
export function iscriviAllAvvio(acceso: boolean): void {
  if (inProva()) return
  app.setLoginItemSettings({ openAtLogin: acceso })
}
