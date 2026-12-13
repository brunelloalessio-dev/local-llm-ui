// Adding and forgetting repositories: only from the computer's window, because it opens the folder dialog.
// ! Not in `operations.ts`: no other device can point Fioca at a folder.
import { app, BrowserWindow, dialog, ipcMain } from 'electron'
import { publish } from '../eventStream'
import { computerTexts } from '../language'
import { addRepo, findRepo, forgetRepo, setRepoSettings } from './repos'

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

// The notes and the check command of a repository. ! Only from the window: the notes go into every
// coding prompt and the command runs in the repository, so no other device may change them.
ipcMain.handle('coding:settings', (_event, id: unknown) => {
  const repo = findRepo(id)
  return repo ? { notes: repo.notes ?? '', check: repo.check ?? '' } : null
})

ipcMain.handle('coding:save-settings', (_event, id: unknown, notes: unknown, check: unknown) => {
  if (typeof id !== 'string' || !setRepoSettings(id, { notes, check })) return false
  publish({ type: 'cambiato' })
  return true
})
