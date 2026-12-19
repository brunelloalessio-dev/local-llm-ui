// «Save the work» of a Coding chat, only from the computer's window.
// ! Not in `operations.ts`: no other device can make the computer commit.
import { ipcMain } from 'electron'
import { publish } from '../eventStream'
import { commitWorkSave, proposeWorkSave } from './saveWork'

ipcMain.handle('coding:save-work-propose', (_event, conversationId: unknown) => proposeWorkSave(conversationId))

ipcMain.handle('coding:save-work-commit', async (_event, conversationId: unknown, files: unknown, message: unknown) => {
  const result = await commitWorkSave(conversationId, files, message)
  // The bar of the chat shows how many files are changed: it has to count again.
  if (result.ok) publish({ type: 'cambiato' })
  return result
})
