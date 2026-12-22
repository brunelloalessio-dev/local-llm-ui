// «Chiedi a margine»: a question about one answer opens a temporary chat and leaves the original alone.
import { devices, webkit } from '@playwright/test'
import { expect, SEEDED_TITLE, skipNews, test } from './app'

test('on a narrow window asking on the side opens a sheet over the chat, and the original keeps its messages', async ({
  fioca
}) => {
  const { window, ollama } = fioca
  await window.setViewportSize({ width: 700, height: 760 })
  await expect(window.locator('#messaggio')).toBeEnabled()
  const before = await window.locator('.msg-in').count()
  await window.getByRole('button', { name: 'Altro' }).last().click()
  await window.getByRole('menuitem', { name: 'Questa chat' }).click()
  await window.getByRole('menuitem', { name: 'Chiedi a margine' }).click()
  const sheet = window.getByRole('dialog', { name: 'A margine' })
  await expect(sheet).toBeVisible()
  await expect(sheet.getByText('Una lente raccoglie la luce')).toBeVisible()
  // Nothing asked yet: nothing to keep.
  await expect(sheet.getByRole('button', { name: 'Tieni' })).toHaveCount(0)
  ollama.replies.push('Una lente piega i raggi.')
  const box = sheet.getByRole('textbox', { name: 'Domanda a margine' })
  await box.fill('Che vuol dire lente?')
  await box.press('Enter')
  await expect(sheet.getByText('Una lente piega i raggi.')).toBeVisible()
  // The model got the quoted answer as context.
  expect(ollama.contexts.at(-1)).toContain('Una lente raccoglie la luce')
  await sheet.getByRole('button', { name: 'Chiudi' }).click()
  await expect(sheet).toHaveCount(0)
  await expect(window.getByText('Che vuol dire lente?')).toHaveCount(0)
  await expect(window.locator('.msg-in')).toHaveCount(before)
  await expect(window.getByText(SEEDED_TITLE).first()).toBeVisible()
})

test('«Keep» turns the side question into a chat of its own, titled by the question, and opens it', async ({
  fioca
}) => {
  const { window, ollama } = fioca
  await window.setViewportSize({ width: 1200, height: 800 })
  await expect(window.locator('#messaggio')).toBeEnabled()
  await window.getByRole('button', { name: 'Altro' }).last().click()
  await window.getByRole('menuitem', { name: 'Questa chat' }).click()
  await window.getByRole('menuitem', { name: 'Chiedi a margine' }).click()
  const panel = window.getByRole('complementary', { name: 'A margine' })
  ollama.replies.push('Una lente piega i raggi.')
  const box = panel.getByRole('textbox', { name: 'Domanda a margine' })
  await box.fill('Che vuol dire lente?')
  await box.press('Enter')
  await expect(panel.getByText('Una lente piega i raggi.')).toBeVisible()
  await panel.getByRole('button', { name: 'Tieni' }).click()
  await expect(panel).toHaveCount(0)
  // The kept chat is open, in the list with the question as its title, and leads back to the original.
  await expect(window.getByText('Una lente piega i raggi.')).toBeVisible()
  await expect(window.getByRole('button', { name: 'Apri la chat originale' })).toBeVisible()
  await expect(window.getByRole('navigation').getByText('Che vuol dire lente?')).toBeVisible()
  await window.getByRole('button', { name: 'Apri la chat originale' }).click()
  await expect(window.getByText('Una lente raccoglie la luce').first()).toBeVisible()
  await expect(window.getByText('Che vuol dire lente?')).toHaveCount(1)
})

test('on a wide window the question goes in a panel beside the chat, which stays as it was', async ({ fioca }) => {
  const { window, ollama } = fioca
  await window.setViewportSize({ width: 1200, height: 800 })
  await expect(window.locator('#messaggio')).toBeEnabled()
  const before = await window.locator('.msg-in').count()
  await window.getByRole('button', { name: 'Altro' }).last().click()
  await window.getByRole('menuitem', { name: 'Questa chat' }).click()
  await window.getByRole('menuitem', { name: 'Chiedi a margine' }).click()
  const panel = window.getByRole('complementary', { name: 'A margine' })
  await expect(panel).toBeVisible()
  // The answer is quoted, and the open chat is still the original one.
  await expect(panel.getByText('Una lente raccoglie la luce')).toBeVisible()
  await expect(window.getByRole('button', { name: 'Apri la chat originale' })).toHaveCount(0)
  ollama.replies.push('Una lente piega i raggi.')
  const box = panel.getByRole('textbox', { name: 'Domanda a margine' })
  await box.fill('Che vuol dire lente?')
  await box.press('Enter')
  await expect(panel.getByText('Una lente piega i raggi.')).toBeVisible()
  // The model got the quoted answer as context.
  expect(ollama.contexts.at(-1)).toContain('Una lente raccoglie la luce')
  // The open chat did not take the question: it is only in the panel.
  await expect(window.getByText('Che vuol dire lente?')).toHaveCount(1)
  await expect(window.locator('.msg-in')).toHaveCount(before)
  // A message in the open chat leaves the panel as it is, and the panel can still ask.
  ollama.replies.push('Il faro guida le navi.')
  await window.locator('#messaggio').fill('E il faro?')
  await window.locator('#messaggio').press('Enter')
  await expect(window.getByText('Il faro guida le navi.')).toBeVisible()
  const afterMain = await window.locator('.msg-in').count()
  await expect(panel.getByText('Una lente piega i raggi.')).toBeVisible()
  ollama.replies.push('Sì, è una lente.')
  await box.fill('Davvero?')
  await box.press('Enter')
  await expect(panel.getByText('Sì, è una lente.')).toBeVisible()
  await panel.getByRole('button', { name: 'Chiudi' }).click()
  await expect(panel).toHaveCount(0)
  await expect(window.getByText('Che vuol dire lente?')).toHaveCount(0)
  await expect(window.locator('.msg-in')).toHaveCount(afterMain)
  // The title of the chat is the one it had.
  await expect(window.getByText(SEEDED_TITLE).first()).toBeVisible()
})

test.describe('with a project document', () => {
  test.use({
    extra: {
      projectDocuments: [{ name: 'Polizza.pdf', text: '[pagina 1]\nCondizioni.\n\n[pagina 2]\nIl faro è assicurato.' }]
    }
  })

  test('the side answer shows the work, and its page cites the document the search found', async ({ fioca }) => {
    const { window, ollama } = fioca
    await window.setViewportSize({ width: 1200, height: 800 })
    await expect(window.locator('#messaggio')).toBeEnabled()
    await window.getByRole('button', { name: 'Altro' }).last().click()
    await window.getByRole('menuitem', { name: 'Questa chat' }).click()
    await window.getByRole('menuitem', { name: 'Chiedi a margine' }).click()
    const panel = window.getByRole('complementary', { name: 'A margine' })
    ollama.replies.push({ tool: 'cerca_documenti', args: { query: 'faro assicurato' } })
    ollama.replies.push('Sì, è assicurato [pagina 2].')
    const box = panel.getByRole('textbox', { name: 'Domanda a margine' })
    await box.fill('Il faro è assicurato?')
    await box.press('Enter')
    await panel.getByRole('button', { name: 'Apri il documento a pagina 2' }).click()
    const viewer = window.getByRole('dialog')
    await expect(viewer.getByRole('heading', { name: 'Polizza.pdf' })).toBeVisible()
  })
})

test('on a phone the side sheet closes when pulled down by its handle', async ({ fioca }) => {
  const { window } = fioca
  await window.setViewportSize({ width: 390, height: 800 })
  await expect(window.locator('#messaggio')).toBeEnabled()
  await window.getByRole('button', { name: 'Altro' }).last().click()
  await window.getByRole('menuitem', { name: 'Questa chat' }).click()
  await window.getByRole('menuitem', { name: 'Chiedi a margine' }).click()
  const sheet = window.getByRole('dialog', { name: 'A margine' })
  await expect(sheet).toBeVisible()
  const handle = sheet.locator('[data-vaul-handle]')
  // A sheet still coming up ignores a pull: it is given the time to arrive.
  await window.waitForTimeout(700)
  const box = await handle.boundingBox()
  if (!box) throw new Error('no handle')
  await window.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
  await window.mouse.down()
  await window.mouse.move(box.x + box.width / 2, box.y + 500, { steps: 12 })
  await window.mouse.up()
  await expect(sheet).toHaveCount(0)
})

test('on a phone the side sheet comes back when the computer does not answer the closing', async ({ fioca }) => {
  await expect(fioca.window.locator('#messaggio')).toBeEnabled()
  const browser = await webkit.launch()
  try {
    const phone = await browser.newPage({ ...devices['iPhone 15'], serviceWorkers: 'block' })
    await skipNews(phone)
    await phone.goto(fioca.address)
    await phone.getByRole('button', { name: 'Altro' }).last().tap()
    await phone.getByRole('menuitem', { name: 'Questa chat' }).click()
    await phone.getByRole('menuitem', { name: 'Chiedi a margine' }).click()
    const sheet = phone.getByRole('dialog', { name: 'A margine' })
    const closing = '**/api/conversations/delete'
    await phone.route(closing, (route) => route.abort())
    await sheet.getByRole('button', { name: 'Chiudi' }).tap()
    // Gone from the screen for a moment, then back, ready to be closed again.
    await phone.waitForTimeout(1500)
    await expect(sheet).toBeVisible()
    await phone.unroute(closing)
    await sheet.getByRole('button', { name: 'Chiudi' }).tap()
    await expect(sheet).toHaveCount(0)
  } finally {
    await browser.close()
  }
})
