// «Write with Fioca»: a text beside the chat, the changes of the model one at a time, and not a word lost.
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { webkit, type Page } from '@playwright/test'
import { expect, skipNews, test } from './app'

/** Opens an empty text from the plus of the message box. */
async function start(window: Page) {
  await expect(window.locator('#messaggio')).toBeEnabled()
  await window.getByRole('button', { name: 'Allega' }).click()
  await window.getByRole('menuitem', { name: 'Scrivi con Fioca' }).click()
  const paper = window.getByRole('textbox', { name: 'Il testo', exact: true })
  await paper.click()
  return paper
}

/** Sends a message, and the model answers with a whole new text. */
async function ask(fioca: { window: Page; ollama: { replies: unknown[] } }, text: string, revised: string) {
  const { window, ollama } = fioca
  ollama.replies.push({ tool: 'proponi_revisione', args: { testo: revised } }, 'Ho proposto le modifiche.')
  await window.locator('#messaggio').fill(text)
  await window.getByRole('button', { name: 'Invia' }).click()
}

/** The texts kept on disk. */
const onDisk = (folder: string) =>
  (JSON.parse(readFileSync(join(folder, 'dati.json'), 'utf8')).kept ?? []) as {
    name: string
    writing: { text: string; proposal?: unknown }
  }[]

test('the model proposes, and only the clicks change the text', async ({ fioca }) => {
  const { window, ollama } = fioca
  await window.setViewportSize({ width: 1280, height: 800 })
  const paper = await start(window)
  await window.keyboard.type('# Rumori in cortile\nVi scrivo per lamentarmi sui rumori della sera.\nPropongo di:\n')
  await window.keyboard.type('- chiudere il cancello alle 22')
  await expect(paper.locator('h1')).toHaveText('Rumori in cortile')
  await expect(paper.locator('ul > li')).toHaveText(['chiudere il cancello alle 22'])

  await ask(
    fioca,
    'Rendi l’inizio più gentile',
    '# Rumori in cortile\n\nVi scrivo per chiedere una mano sui rumori della sera.\n\nPropongo di:\n\n- chiudere il cancello alle 22\n- avvisare prima delle feste'
  )
  const panel = window.getByRole('complementary', { name: 'Scrivi con Fioca' })
  await expect(panel.getByText('2 modifiche da decidere')).toBeVisible()
  expect(ollama.questions.find((question) => question.includes('Rendi l’inizio'))).toContain(
    'Vi scrivo per lamentarmi sui rumori della sera.'
  )
  await expect(paper.locator('del')).toHaveText('lamentarmi')
  if (process.env.SHOT) await window.screenshot({ path: `${process.env.SHOT}/writing.png` })

  // One in, then taken back with Undo, then in again; the other out.
  await paper.getByRole('button', { name: 'Accetta questa modifica' }).first().click()
  await expect(paper.locator('del')).toHaveCount(0)
  await window.keyboard.press('ControlOrMeta+z')
  await expect(paper.locator('del')).toHaveText('lamentarmi')
  await paper.getByRole('button', { name: 'Accetta questa modifica' }).first().click()
  await paper.getByRole('button', { name: 'Rifiuta questa modifica' }).click()
  await expect(paper.locator('ul > li')).toHaveCount(1)
  await expect(paper).toContainText('Vi scrivo per chiedere una mano sui rumori della sera.')

  // Closed at once and opened again from the collection: nothing is missing.
  await paper.locator('li').click()
  await window.keyboard.press('End')
  await window.keyboard.type(' in punto')
  await panel.getByRole('button', { name: 'Chiudi' }).click()
  await window.getByRole('button', { name: 'Raccolta', exact: true }).click()
  await window.getByRole('button', { name: /^Rumori in cortile/ }).click()
  await expect(paper.locator('li')).toHaveText('chiudere il cancello alle 22 in punto')
})

test('words typed while the model answers, and inside a proposal, stay', async ({ fioca }) => {
  const { window, app } = fioca
  await window.setViewportSize({ width: 1280, height: 800 })
  const folder = await app.evaluate(({ app: running }) => running.getPath('userData'))
  const paper = await start(window)
  await window.keyboard.type('Prima frase qui.')
  await ask(fioca, 'Continua', 'Prima frase qui.\n\nSeconda frase di Fioca.')
  await expect(paper.locator('ins')).toHaveText('Seconda frase di Fioca.')
  // Inside the proposal: the words are mine, and stay when it is rejected.
  await paper.locator('ins').click({ position: { x: 40, y: 8 } })
  await window.keyboard.type('MIO')
  await expect(paper.locator('ins')).toHaveCount(2)
  await window.getByRole('button', { name: 'Rifiuta tutte' }).click()
  await expect(paper.locator('p')).toHaveText(['Prima frase qui.', 'MIO'])

  // The app is closed with the last letter just typed.
  await window.keyboard.type(' fino all’ultima')
  const closed = app.waitForEvent('close')
  await app.evaluate(({ app: running }) => running.quit()).catch(() => undefined)
  await closed
  expect(onDisk(folder).map((thing) => thing.writing.text)).toEqual(['Prima frase qui.\n\nMIO fino all’ultima'])
})

test('cut and pasted, a paragraph takes no proposal with it; a year is not a list', async ({ fioca }) => {
  const { window } = fioca
  await window.setViewportSize({ width: 1280, height: 800 })
  const paper = await start(window)
  await window.keyboard.type('1995. Un anno bello.\nUno due tre quattro cinque.')
  await expect(paper.locator('ol')).toHaveCount(0)
  await ask(fioca, 'Cambia', '1995. Un anno bello.\n\nUno due tre sei cinque.')
  await expect(paper.locator('ins')).toContainText('sei')
  await paper.locator('p').last().click()
  await window.keyboard.press('ControlOrMeta+a')
  await window.keyboard.press('ControlOrMeta+x')
  await expect(paper).toHaveText('')
  await window.keyboard.press('ControlOrMeta+v')
  await expect(paper).toContainText('Uno due tre quattro cinque.')
  await expect(paper).not.toContainText('sei')
  await expect(paper).toContainText('1995. Un anno bello.')
})

test('what the phone decided is shown here too, without a copy', async ({ fioca }) => {
  const { window, address, app } = fioca
  await window.setViewportSize({ width: 1280, height: 800 })
  const folder = await app.evaluate(({ app: running }) => running.getPath('userData'))
  const paper = await start(window)
  await window.keyboard.type('Prima frase qui.')
  await ask(fioca, 'Continua', 'Prima frase qui.\n\nSeconda frase di Fioca.')
  await expect(paper.locator('ins')).toHaveText('Seconda frase di Fioca.')
  const browser = await webkit.launch()
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true })
    await skipNews(page)
    await page.goto(address)
    await page.getByRole('button', { name: 'Apri il testo' }).tap()
    await page.getByRole('button', { name: 'Accetta tutte' }).tap()
    await expect(page.getByText('Salvato', { exact: true })).toBeVisible()
    await expect.poll(() => onDisk(folder)[0].writing.text).toContain('Seconda')
  } finally {
    await browser.close()
  }
  await window.getByRole('button', { name: 'Apri il testo' }).click()
  await expect(paper.locator('ins')).toHaveCount(0)
  await expect(paper).toContainText('Seconda frase di Fioca.')
  await paper.locator('p').last().click()
  await window.keyboard.press('End')
  await window.keyboard.type(' Mia.')
  await expect
    .poll(() => onDisk(folder).map((thing) => thing.writing.text))
    .toEqual(['Prima frase qui.\n\nSeconda frase di Fioca. Mia.'])
})

test('from the phone a text is read and its changes are decided', async ({ fioca }) => {
  const { window, address } = fioca
  await window.setViewportSize({ width: 1280, height: 800 })
  await start(window)
  await window.keyboard.type('Prima frase qui.')
  await ask(fioca, 'Continua', 'Prima frase qui.\n\nSeconda frase di Fioca.')
  await expect(window.getByText('1 modifica da decidere')).toBeVisible()
  await window.getByRole('complementary').getByRole('button', { name: 'Chiudi' }).click()

  const browser = await webkit.launch()
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true })
    await skipNews(page)
    await page.goto(address)
    await page.getByRole('button', { name: 'Apri il testo' }).tap()
    const paper = page.getByRole('textbox', { name: 'Il testo', exact: true })
    await expect(paper.locator('ins')).toHaveText('Seconda frase di Fioca.')
    await expect(paper).toHaveAttribute('contenteditable', 'false')
    if (process.env.SHOT) await page.screenshot({ path: `${process.env.SHOT}/writing-phone.png` })
    await page.getByRole('button', { name: 'Accetta tutte' }).tap()
    await expect(paper.locator('ins')).toHaveCount(0)
    await expect(page.getByText('Salvato', { exact: true })).toBeVisible()
  } finally {
    await browser.close()
  }
  await window.getByRole('button', { name: 'Apri il testo' }).click()
  await expect(window.getByRole('textbox', { name: 'Il testo', exact: true })).toContainText('Seconda frase di Fioca.')
})
