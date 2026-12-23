// Putting things in order by hand: projects and pinned chats in the sidebar, the things of a list, with the mouse
// and from the keyboard. A chat still goes into a project by dragging its row.
import { devices, webkit, type Locator, type Page } from '@playwright/test'
import { expect, skipNews, test } from './app'

test.use({
  extra: {
    settings: {
      quaderni: [
        { id: 'personale', nome: 'Personale', nota: '' },
        { id: 'casa', nome: 'Casa', nota: '' },
        { id: 'lavoro', nome: 'Lavoro', nota: '' },
        { id: 'viaggi', nome: 'Viaggi', nota: '' }
      ]
    }
  }
})

/**
 * Drags a grip onto another row, a few steps at a time as a hand does, and lets go once the app says the row is at
 * that place.
 */
async function drag(window: Page, grip: Locator, target: Locator, place: string) {
  await grip.hover()
  const from = (await grip.boundingBox())!
  const to = (await target.boundingBox())!
  await window.mouse.down()
  await window.mouse.move(from.x + 4, from.y + from.height / 2 + 8, { steps: 3 })
  await window.mouse.move(from.x + 4, to.y + to.height / 2, { steps: 10 })
  // ! The rows step aside a moment after the pointer, later on a slow computer: let go after a fixed time, the row was one
  // place short on Windows (22 and 23/12/2026). Each small move makes it look again from where the rows are now.
  let nudge = 0
  await expect(async () => {
    nudge = nudge ? 0 : 2
    await window.mouse.move(from.x + 4, to.y + to.height / 2 - nudge)
    await expect(window.getByText(place)).toBeAttached({ timeout: 300 })
  }).toPass({ timeout: 15_000 })
  await window.mouse.up()
}

test('a project is moved by its grip, and a chat still goes into a project', async ({ fioca }) => {
  const { window } = fioca
  const list = window.getByRole('navigation', { name: 'Conversazioni' })
  const folders = list.getByRole('button', { name: /^(Casa|Lavoro|Viaggi)$/ })
  await expect(folders).toHaveText(['Casa', 'Lavoro', 'Viaggi'])
  // Closed, and without the first tries below, the three are in sight together: a list that scrolls while a row is
  // dragged would leave the target somewhere else.
  await window.getByRole('button', { name: 'Nascondi dalla barra' }).click()
  for (const folder of await folders.all()) await folder.click()
  await list.getByText('Viaggi').hover()
  if (process.env.SHOT) await window.screenshot({ path: `${process.env.SHOT}/reorder.png` })
  await drag(window, list.getByRole('button', { name: 'Sposta «Viaggi»' }), folders.first(), 'Posto 1 di 3.')
  await expect(folders).toHaveText(['Viaggi', 'Casa', 'Lavoro'])
  await window.reload()
  await expect(folders).toHaveText(['Viaggi', 'Casa', 'Lavoro'])
  await list.getByText('Il faro').dragTo(folders.last())
  await expect(folders.last()).toHaveAttribute('aria-expanded', 'true')
  await expect(list.getByRole('listitem').filter({ hasText: 'Lavoro' }).first()).toContainText('Il faro')
})

test('from the keyboard a thing of a list goes up, and says where it is', async ({ fioca }) => {
  const { window } = fioca
  await window.getByRole('button', { name: 'Liste' }).click()
  const sheet = window.getByRole('dialog')
  for (const thing of ['latte', 'pane', 'uova']) {
    await sheet.getByRole('textbox', { name: 'Cosa aggiungere' }).fill(thing)
    await sheet.getByRole('button', { name: 'Aggiungi', exact: true }).click()
    await expect(sheet.getByRole('checkbox', { name: thing })).toBeVisible()
  }
  const names = () =>
    sheet
      .getByRole('listitem')
      .filter({ has: window.getByRole('checkbox') })
      .allInnerTexts()
  await sheet.getByRole('button', { name: 'Sposta «uova»' }).focus()
  await window.keyboard.press('Space')
  await expect(window.getByText('Riga presa, posto 3 di 3.')).toBeAttached()
  // The rows are measured just after the start: a hand is slower than this, a test is not.
  await window.waitForTimeout(150)
  await window.keyboard.press('ArrowUp')
  await expect(window.getByText('Posto 2 di 3.')).toBeAttached()
  await window.keyboard.press('Space')
  await expect.poll(names).toEqual(['latte', 'uova', 'pane'])
  // Escape puts it back, and does not close the sheet.
  await sheet.getByRole('button', { name: 'Sposta «latte»' }).focus()
  await window.keyboard.press('Space')
  await window.waitForTimeout(150)
  await window.keyboard.press('ArrowDown')
  await expect(window.getByText('Posto 2 di 3.')).toBeAttached()
  await window.keyboard.press('Escape')
  await expect(sheet).toBeVisible()
  expect(await names()).toEqual(['latte', 'uova', 'pane'])
  if (process.env.SHOT) await window.screenshot({ path: `${process.env.SHOT}/reorder-list.png` })
})

test('on the phone the grips are always there, and a finger moves a project', async ({ fioca }) => {
  const browser = await webkit.launch()
  try {
    const phone = await browser.newPage({ ...devices['iPhone 15'], serviceWorkers: 'block' })
    await skipNews(phone)
    await phone.goto(fioca.address)
    await phone.getByRole('button', { name: 'Conversazioni', exact: true }).tap()
    const list = phone.getByRole('navigation', { name: 'Conversazioni' })
    const folders = list.getByRole('button', { name: /^(Casa|Lavoro|Viaggi)$/ })
    const grip = list.getByRole('button', { name: 'Sposta «Casa»' })
    await expect(grip).toHaveCSS('opacity', '1')
    // A finger on the grip must not scroll the list or pull the menu.
    await expect(grip).toHaveCSS('touch-action', 'none')
    if (process.env.SHOT) await phone.screenshot({ path: `${process.env.SHOT}/reorder-phone.png` })
    await drag(phone, grip, folders.last(), 'Posto 3 di 3.')
    await expect(folders).toHaveText(['Lavoro', 'Viaggi', 'Casa'])
    await expect(fioca.window.getByRole('button', { name: /^(Casa|Lavoro|Viaggi)$/ })).toHaveText([
      'Lavoro',
      'Viaggi',
      'Casa'
    ])
  } finally {
    await browser.close()
  }
})
