// The diary: a page told or written, kept in a project of its own, found again and opened. ! The ears are made up.
import type { ElectronApplication } from '@playwright/test'
import { expect, openEntry, test } from './app'

/** Ears that hear these words, and say the last of them a moment after they are stopped, as the real ones do. */
const madeUpEars = (app: ElectronApplication, heard: string) =>
  app.evaluate(({ ipcMain }, words) => {
    ipcMain.removeHandler('voice:start')
    ipcMain.handle('voice:start', (event) => {
      setTimeout(() => event.sender.send('voice:text', words.slice(0, -3)), 50)
      ipcMain.once('voice:stop', () =>
        setTimeout(() => {
          event.sender.send('voice:text', words)
          event.sender.send('voice:end')
        }, 400)
      )
      return true
    })
  }, heard)

test('a page is told, corrected, kept in its project, found and deleted', async ({ fioca }) => {
  const { app, window, ollama } = fioca
  const onMac = process.platform === 'darwin'
  await madeUpEars(app, 'Cena da Marta con il panettone')
  await openEntry(window, 'Diario')
  const sheet = window.getByRole('dialog', { name: 'Diario' })
  await expect(sheet.getByText('Com’è andata oggi?')).toBeVisible()
  if (onMac) {
    await sheet.getByRole('button', { name: 'Racconta, due minuti' }).click()
    await expect(sheet.getByText('Cena da Marta con il panett')).toBeVisible()
    if (process.env.SHOT) await window.screenshot({ path: `${process.env.SHOT}/diary-listening.png` })
    await sheet.getByRole('button', { name: 'Ho finito' }).click()
    // The last words are still coming: nothing can be kept or thrown away until they are here.
    await expect(sheet.getByRole('button', { name: 'Tieni' })).toBeDisabled()
    await expect(sheet.getByRole('button', { name: 'Butta' })).toBeDisabled()
    await expect(sheet.getByRole('textbox', { name: 'La pagina di oggi' })).toBeEnabled()
    await expect(sheet.getByRole('textbox', { name: 'La pagina di oggi' })).toHaveValue(
      'Cena da Marta con il panettone'
    )
  } else await sheet.getByRole('button', { name: 'Scrivi' }).click()
  await sheet.getByRole('textbox', { name: 'La pagina di oggi' }).fill('Cena da Marta con il panettone.')
  await sheet.getByRole('button', { name: 'Tieni' }).click()
  const pages = sheet.getByRole('region', { name: 'Pagine' })
  await expect(pages.getByRole('button', { name: /^Oggi · .*Cena da Marta/ })).toBeVisible()
  await expect(sheet.getByText('C’è altro da raccontare?')).toBeVisible()

  // A second time goes on the same page, also into the box where the page is being corrected; closing loses neither.
  await pages.getByRole('button', { name: /Cena da Marta/ }).click()
  const page = pages.getByRole('textbox', { name: 'Il testo della pagina' })
  await page.fill('Cena da Marta con il panettone buono.')
  await sheet.getByRole('button', { name: 'Scrivi' }).click()
  await sheet.getByRole('textbox', { name: 'La pagina di oggi' }).fill('Poi due passi.')
  await window.keyboard.press('Escape')
  await expect(sheet).toBeHidden()
  await openEntry(window, 'Diario')
  await expect(page).toHaveValue('Cena da Marta con il panettone buono.')
  await sheet.getByRole('button', { name: 'Tieni' }).click()
  await expect(page).toHaveValue('Cena da Marta con il panettone buono.\nPoi due passi.')
  await pages.getByRole('button', { name: 'Salva' }).click()
  await expect(page).toHaveCount(0)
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

/** A day of the month before, and today, as the documents of the diary write them. */
const now = new Date()
const key = (date: Date) =>
  [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')].join('-')
const before = new Date(now.getFullYear(), now.getMonth() - 1, 5)
/** A day as the calendar says it. */
const said = (date: Date) => date.toLocaleDateString('it-IT', { day: 'numeric', month: 'long' })

test.describe('with pages of two months', () => {
  test.use({
    extra: {
      settings: {
        quaderni: [
          { id: 'personale', nome: 'Personale', nota: '' },
          { id: 'diario', nome: 'Diario', nota: '' }
        ]
      },
      projectDocuments: [
        {
          name: 'Diario 2026',
          project: 'diario',
          text: `[${key(before)}, prima] Chiuso il preventivo del tetto.\n\n[${key(now)}, oggi] Cena da Marta.`
        }
      ]
    }
  })

  test('the month shows the days with a page and opens them, and the diary is asked in its project', async ({
    fioca
  }) => {
    const { window, ollama } = fioca
    await openEntry(window, 'Diario')
    const sheet = window.getByRole('dialog', { name: 'Diario' })
    const month = sheet.getByRole('region', { name: 'Il mese in uno sguardo' })
    const pages = sheet.getByRole('region', { name: 'Pagine' })
    await expect(month.getByRole('button', { name: `${said(now)}, pagina scritta`, exact: true })).toBeEnabled()
    await expect(month.getByRole('button', { name: /pagina scritta/ })).toHaveCount(1)
    const arrows = month.getByRole('navigation').getByRole('button')
    await expect(arrows.last()).toHaveAttribute('aria-disabled', 'true')
    if (process.env.SHOT) {
      await month.scrollIntoViewIfNeeded()
      await window.screenshot({ path: `${process.env.SHOT}/diary-month.png` })
      await window.setViewportSize({ width: 390, height: 800 })
      await window.evaluate(() => document.documentElement.classList.add('light'))
      await month.scrollIntoViewIfNeeded()
      await window.screenshot({ path: `${process.env.SHOT}/diary-month-light-390.png` })
      await window.evaluate(() => document.documentElement.classList.remove('light'))
      await window.setViewportSize({ width: 1100, height: 800 })
    }
    await arrows.first().click()
    await expect(arrows.first()).toHaveAttribute('aria-disabled', 'true')
    await expect(
      month.getByRole('button', { name: said(new Date(before.getTime() + 86_400_000)), exact: true })
    ).toBeDisabled()

    // A day opens its page, also when a search was hiding it; what is being written in another stays.
    await pages.getByRole('button', { name: /Cena da Marta/ }).click()
    await pages.getByRole('textbox', { name: 'Il testo della pagina' }).fill('Cena da Marta e Paolo.')
    await pages.getByRole('searchbox').fill('Marta')
    await month.getByRole('button', { name: `${said(before)}, pagina scritta`, exact: true }).click()
    const texts = pages.getByRole('textbox', { name: 'Il testo della pagina' })
    await expect(texts).toHaveCount(2)
    await expect(texts.last()).toHaveValue('Chiuso il preventivo del tetto.')
    await expect(texts.last()).toBeFocused()
    await expect(texts.last()).toBeInViewport()
    await expect(texts.first()).toHaveValue('Cena da Marta e Paolo.')

    await sheet.getByRole('button', { name: 'Chiedi al diario' }).click()
    await expect(sheet).toBeHidden()
    await expect(window.locator('#messaggio')).toBeFocused()
    const open = await window.evaluate(async () => {
      const state = await (globalThis as any).lume.getState()
      return state.conversations.find((chat: any) => chat.id === state.activeId)
    })
    expect(open).toMatchObject({ quadernoId: 'diario', webSearch: false, messages: [] })
    expect(ollama.questions).toHaveLength(0)
  })
})

test('what was told survives the sheet, and the model of this computer puts it in order without a chat', async ({
  fioca
}) => {
  test.skip(process.platform !== 'darwin', 'one can tell only where the computer has ears')
  const { app, window, ollama } = fioca
  const told = 'allora ehm oggi cena da Marta con il panettone'
  const tidied = 'Oggi cena da Marta, con il panettone.'
  await madeUpEars(app, told)
  const chats = () =>
    window.evaluate(async () => (await (globalThis as any).lume.getState()).conversations.map((chat: any) => chat.id))
  const had = await chats()
  await openEntry(window, 'Diario')
  const sheet = window.getByRole('dialog', { name: 'Diario' })
  const text = sheet.getByRole('textbox', { name: 'La pagina di oggi' })
  await sheet.getByRole('button', { name: 'Racconta, due minuti' }).click()
  await expect(sheet.getByText(told.slice(0, -3))).toBeVisible()
  // Closed while it listens: the words are there when it opens again.
  await window.keyboard.press('Escape')
  await expect(sheet).toBeHidden()
  await openEntry(window, 'Diario')
  await expect(text).toHaveValue(told)

  // An answer with nothing in it leaves everything as it was.
  ollama.chores.push('')
  await sheet.getByRole('button', { name: 'Metti in ordine' }).click()
  await expect(sheet.getByRole('alert')).toContainText('Resta com’era')
  await expect(text).toHaveValue(told)

  ollama.chores.push(tidied, tidied)
  await sheet.getByRole('button', { name: 'Metti in ordine' }).click()
  await expect(sheet.getByText(tidied)).toBeVisible()
  await expect(sheet.getByText(told)).toBeVisible()
  if (process.env.SHOT) await window.screenshot({ path: `${process.env.SHOT}/diary-tidy.png` })
  await sheet.getByRole('button', { name: 'Lascia com’era' }).click()
  await expect(text).toHaveValue(told)
  if (process.env.SHOT) await window.screenshot({ path: `${process.env.SHOT}/diary-draft.png` })
  await sheet.getByRole('button', { name: 'Metti in ordine' }).click()
  await sheet.getByRole('button', { name: 'Usa il testo sistemato' }).click()
  await expect(text).toHaveValue(tidied)
  // The last words of the ears come late: they must not cover what was chosen.
  await app.evaluate(({ BrowserWindow }, words) => {
    for (const one of BrowserWindow.getAllWindows()) one.webContents.send('voice:text', words)
  }, told)
  await expect(text).toHaveValue(tidied)
  expect(await chats()).toEqual(had)

  // Thrown away is thrown away.
  await sheet.getByRole('button', { name: 'Butta' }).click()
  await window.keyboard.press('Escape')
  await expect(sheet).toBeHidden()
  await openEntry(window, 'Diario')
  await expect(sheet.getByText('Com’è andata oggi?')).toBeVisible()
})

test('the diary is never sent to a model that is not on this computer', async ({ fioca }) => {
  const { window, ollama } = fioca
  await expect(window.locator('#messaggio')).toBeEnabled()
  const answer = await window.evaluate(async () => {
    const lume = (globalThis as any).lume
    await lume.saveSettings({ defaultModel: 'glm-5:cloud' })
    return lume.diary.tidy('allora ehm oggi cena da Marta con il panettone')
  })
  expect(answer).toEqual({ ok: false, reason: 'online' })
  expect(ollama.questions).toHaveLength(0)
})
