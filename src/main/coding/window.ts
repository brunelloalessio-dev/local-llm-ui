// Adding and forgetting repositories: only from the computer's window, because it opens the folder dialog.
// ! Not in `operations.ts`: no other device can point Fioca at a folder.
import { app, BrowserWindow, dialog, ipcMain } from 'electron'
import { publish } from '../eventStream'
import { computerTexts } from '../language'
import { addRepo, findRepo, forgetRepo } from './repos'

ipcMain.handle('coding:add', async (event) => {
  const texts = computerTexts().coding.sidebar
  const win = BrowserWindow.fromWebContents(event.sender)
  const options = {
    title: texts.pickFolder,
    properties: ['openDirectory'] as 'openDirectory'[],
    defaultPath: app.getPath('home')
  }
  const result = win ? await dialog.showOpenDialog(win, options) : await dialog.showOpenDialog(options)
  if (result.canceled || !result.filePaths[0]) return { ok: false }
  const repo = await addRepo(result.filePaths[0])
  if (!repo) return { ok: false, error: texts.notRepo }
  publish({ type: 'cambiato' })
  return { ok: true }
})

ipcMain.handle('coding:forget', (_event, id: unknown) => {
  if (!findRepo(id)) return
  forgetRepo(String(id))
  publish({ type: 'cambiato' })
})
