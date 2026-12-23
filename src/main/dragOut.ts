import { app, ipcMain, nativeImage } from 'electron'
import { createHash } from 'node:crypto'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { dragFile } from '../shared/dragOut'

/**
 * Where the dragged files are written. They stay until Fioca closes: a mail may read one a while after the drop.
 *
 * @returns the folder, in the computer's temporary one, its own for each data folder
 */
const folder = () => {
  const data = createHash('sha1').update(app.getPath('userData')).digest('hex').slice(0, 8)
  return join(app.getPath('temp'), `fioca-drag-${data}`)
}

/** Removes every file dragged out until now. */
const empty = () => {
  // ! A second copy loads this too before it quits: it must not remove the files of the one in use.
  if (app.hasSingleInstanceLock()) rmSync(folder(), { recursive: true, force: true })
}

// * Lets a card be dragged to the Finder, the Explorer or a mail. Window only: nothing on the network reaches it.
void app.whenReady().then(empty)
app.on('will-quit', empty)
ipcMain.on('drag:out', (event, name: unknown, content: unknown) => {
  const file = dragFile(name, content)
  if (!file) return
  const icon = app.isPackaged ? join(process.resourcesPath, 'icona.png') : join(app.getAppPath(), 'build', 'icon.png')
  try {
    mkdirSync(folder(), { recursive: true, mode: 0o700 })
    // One folder per drag: two files with the same name do not overwrite each other.
    const path = join(mkdtempSync(join(folder(), 'x')), file.name)
    writeFileSync(path, file.content, { mode: 0o600 })
    event.sender.startDrag({ file: path, icon: nativeImage.createFromPath(icon).resize({ width: 64, height: 64 }) })
  } catch (problem) {
    console.error('Drag out failed', problem)
  }
})
