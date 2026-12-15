// «Export my data» from Settings › Data: writes a readable folder where the person chooses.
// ! Only from the computer's window (IPC, not `operations.ts`): no other device may write on this disk.
import { app, BrowserWindow, dialog, ipcMain } from 'electron'
import { existsSync, mkdirSync, writeFileSync } from 'fs'
import { dirname, join } from 'path'
import { repeatLabel } from '../shared/automations'
import { exportFiles } from '../shared/dataExport'
import { computerTexts } from './language'
import { getState } from './store'
import { projectDocuments } from './projectDocuments'

ipcMain.handle('data:export', async (event): Promise<{ ok: boolean; path?: string; canceled?: boolean }> => {
  const texts = computerTexts().dataExport
  const repeat = computerTexts().automations
  const words = {
    ...texts.files,
    monthDay: (day: Parameters<typeof repeatLabel>[2]) => repeat.midSentence(repeatLabel([], repeat, day))
  }
  const win = BrowserWindow.fromWebContents(event.sender)
  const options = {
    title: texts.pick,
    properties: ['openDirectory', 'createDirectory'] as ('openDirectory' | 'createDirectory')[],
    defaultPath: app.getPath('documents')
  }
  const picked = win ? await dialog.showOpenDialog(win, options) : await dialog.showOpenDialog(options)
  if (picked.canceled || !picked.filePaths[0]) return { ok: false, canceled: true }
  const base = join(picked.filePaths[0], `${texts.folder} ${new Date().toISOString().slice(0, 10)}`)
  // A second export the same day goes next to the first, never over it.
  let folder = base
  for (let count = 2; existsSync(folder); count += 1) folder = `${base} (${count})`
  try {
    const state = getState()
    const documents = Object.fromEntries(
      state.settings.quaderni.map((project) => [project.id, projectDocuments(project.id)])
    )
    for (const file of exportFiles(state, words, documents)) {
      const path = join(folder, file.path)
      mkdirSync(dirname(path), { recursive: true, mode: 0o700 })
      writeFileSync(path, file.text, { encoding: 'utf8', mode: 0o600 })
    }
    return { ok: true, path: folder }
  } catch {
    return { ok: false }
  }
})
