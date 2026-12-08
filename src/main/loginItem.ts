import { app } from 'electron'
import { readFileSync, writeFileSync } from 'fs'
import { join } from 'path'
import { isTestCopy } from './paths'

/**
 * Turns opening at login on or off. Test copies never register: they would start instead of
 * the installed one.
 *
 * @param enabled - whether to open at login
 */
export function setOpenAtLogin(enabled: boolean): void {
  if (isTestCopy()) return
  app.setLoginItemSettings({ openAtLogin: enabled })
}

/**
 * If the app moved (from Lume.app to Fioca.app), the login entry still points to the old
 * place. It is redone only once: whoever removes it from the system settings does not get
 * it back.
 *
 * @param enabled - the current setting
 */
export function renewLoginItem(enabled: boolean): void {
  if (isTestCopy()) return
  const marker = join(app.getPath('userData'), 'avvio.txt')
  const here = app.getPath('exe')
  try {
    if (readFileSync(marker, 'utf8') === here) return
  } catch {
    /* the first time there is no marker */
  }
  try {
    if (enabled) setOpenAtLogin(true)
    writeFileSync(marker, here, 'utf8')
  } catch {
    /* retried at the next launch */
  }
}
