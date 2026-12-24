// The diary: a page told or written, kept in a project of its own, found again and opened. ! The ears are made up.
import { expect, openEntry, test } from './app'

test('a page is told, corrected, kept in its project, found and deleted', async ({ fioca }) => {
  const { app, window, ollama } = fioca
  const onMac = process.platform === 'darwin'
  await app.evaluate(({ ipcMain }) => {
    ipcMain.removeHandler('voice:start')
    ipcMain.handle('voice:start', (event) => {
      setTimeout(() => event.sender.send('voice:text', 'Cena da Marta con il panettone'), 50)
      return true
    })
  })
  await openEntry(window, 'Diario')
  const sheet = window.getByRole('dialog', { name: 'Diario' })
  await expect(sheet.getByText('Com’è andata oggi?')).toBeVisible()
  if (onMac) {
    await sheet.getByRole('button', { name: 'Racconta, due minuti' }).click()
    await expect(sheet.getByText('Cena da Marta con il panettone')).toBeVisible()
    if (process.env.SHOT) await window.screenshot({ path: `${process.env.SHOT}/diary-listening.png` })
    await sheet.getByRole('button', { name: 'Ho finito' }).click()
  } else await sheet.getByRole('button', { name: 'Scrivi' }).click()
  await sheet.getByRole('textbox', { name: 'La pagina di oggi' }).fill('Cena da Marta con il panettone.')
  await sheet.getByRole('button', { name: 'Tieni' }).click()
  const pages = sheet.getByRole('region', { name: 'Pagine' })
  await expect(pages.getByRole('button', { name: /^Oggi · .*Cena da Marta/ })).toBeVisible()
  await expect(sheet.getByText('C’è altro da raccontare?')).toBeVisible()

  // A second time goes on the same page.
  await sheet.getByRole('button', { name: 'Scrivi' }).click()
  await sheet.getByRole('textbox', { name: 'La pagina di oggi' }).fill('Poi due passi.')
  await sheet.getByRole('button', { name: 'Tieni' }).click()
  await expect(pages.getByRole('listitem')).toHaveCount(1)
  await expect(pages.getByRole('listitem')).toContainText('Poi due passi.')
  if (process.env.SHOT) await window.screenshot({ path: `${process.env.SHOT}/diary.png` })
  await pages.getByRole('searchbox').fill('gelato')
  await expect(sheet.getByText('Nessuna pagina con queste parole.')).toBeVisible()
  await pages.getByRole('searchbox').fill('PANETTONE')
  await expect(pages.getByRole('listitem')).toHaveCount(1)

  // It is a project like the others, and nothing was asked of the model.
  await window.keyboard.press('Escape')
  await window.keyboard.press('Escape')
  await expect(sheet).toBeHidden()
  await expect(window.locator('aside').getByRole('button', { name: 'Azioni del progetto Diario' })).toBeVisible()
  expect(ollama.questions).toHaveLength(0)

  await openEntry(window, 'Diario')
  await pages.getByRole('button', { name: /Cena da Marta/ }).click()
  await expect(pages.getByRole('textbox', { name: 'Il testo della pagina' })).toHaveValue(/Marta[^]*passi/)
  window.once('dialog', (dialog) => void dialog.accept())
  await pages.getByRole('button', { name: 'Elimina' }).click()
  await expect(pages).toHaveCount(0)
  await expect(sheet.getByText('Com’è andata oggi?')).toBeVisible()
})
