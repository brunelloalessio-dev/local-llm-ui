// The page for the phone, served by the app to a browser with the size and engine of an iPhone.
// ! WebKit here is not Safari on a real iPhone: the checks on a real phone are still needed.
import { devices, webkit } from '@playwright/test'
import { makeXlsx } from '../test/officeFiles'
import { expect, test, skipNews } from './app'
import { FAKE_REPLY } from './fakeOllama'

test('from the phone a message is sent and both screens show the reply', async ({ fioca }) => {
  const browser = await webkit.launch()
  try {
    const phone = await browser.newPage({ ...devices['iPhone 15'], serviceWorkers: 'block' })
    await skipNews(phone)
    await phone.goto(fioca.address)
    await expect(phone.getByText('Una lente raccoglie la luce')).toBeVisible()

    const box = phone.locator('#messaggio')
    await expect(box).toBeEnabled()
    await box.fill('E di notte?')
    await phone.getByRole('button', { name: 'Invia' }).tap()

    await expect(phone.getByText(FAKE_REPLY)).toBeVisible()
    await expect(fioca.window.getByText(FAKE_REPLY)).toBeVisible()
    expect(fioca.ollama.questions[0]).toContain('E di notte?')
  } finally {
    await browser.close()
  }
})

test('on the phone the list of chats opens over the chat and closes again', async ({ fioca }) => {
  const browser = await webkit.launch()
  try {
    const phone = await browser.newPage({ ...devices['iPhone 15'], serviceWorkers: 'block' })
    await skipNews(phone)
    await phone.goto(fioca.address)
    const drawer = phone.locator('.phone-drawer')
    await expect(drawer).toHaveAttribute('aria-hidden', 'true')

    // The middle of the button is within 28px of the edge, where a swipe of the menu also starts.
    await phone.getByRole('button', { name: 'Conversazioni', exact: true }).tap()
    await expect(drawer).toHaveAttribute('aria-hidden', 'false')
    await drawer.getByRole('button', { name: 'Chiudi', exact: true }).tap()
    await expect(drawer).toHaveAttribute('aria-hidden', 'true')
  } finally {
    await browser.close()
  }
})

test('from the phone an Excel file is attached and its text is sent', async ({ fioca }) => {
  const browser = await webkit.launch()
  try {
    const phone = await browser.newPage({ ...devices['iPhone 15'], serviceWorkers: 'block' })
    await skipNews(phone)
    await phone.goto(fioca.address)
    const box = phone.locator('#messaggio')
    await expect(box).toBeEnabled()

    const xlsx = makeXlsx('<row><c t="inlineStr"><is><t>Stoppini nuovi</t></is></c><c><v>4</v></c></row>')
    await phone.getByRole('button', { name: 'Allega' }).tap()
    const chooser = phone.waitForEvent('filechooser')
    await phone.getByRole('menuitem', { name: 'Documento' }).tap()
    await (await chooser).setFiles([{ name: 'conti.xlsx', mimeType: 'application/octet-stream', buffer: xlsx }])
    await expect(phone.getByText('conti.xlsx')).toBeVisible()

    await box.fill('Quanti sono?')
    await phone.getByRole('button', { name: 'Invia' }).tap()
    await expect(phone.getByText(FAKE_REPLY)).toBeVisible()
    expect(fioca.ollama.questions.at(-1)).toContain('Stoppini nuovi\t4')
  } finally {
    await browser.close()
  }
})

test('on the phone one button opens the switches, and they show what is on', async ({ fioca }) => {
  const browser = await webkit.launch()
  try {
    const phone = await browser.newPage({ ...devices['iPhone 15'], serviceWorkers: 'block' })
    await skipNews(phone)
    await phone.goto(fioca.address)
    await expect(phone.locator('#messaggio')).toBeEnabled()
    await phone.getByRole('button', { name: 'Come mandare il messaggio' }).tap()
    const web = phone.getByRole('button', { name: 'Web', exact: true })
    await expect(web).toHaveAttribute('aria-pressed', 'false')

    await web.tap()
    await expect(web).toHaveAttribute('aria-pressed', 'true')
    await phone.screenshot({ path: process.env.FIOCA_SHOT ?? 'test-results/phone-flags.png' })
  } finally {
    await browser.close()
  }
})

test('the hint about the Home Screen closes with its cross and comes back a month later', async ({ fioca }) => {
  const browser = await webkit.launch()
  try {
    const phone = await browser.newPage({ ...devices['iPhone 15'], serviceWorkers: 'block' })
    await skipNews(phone)
    await phone.goto(fioca.address)
    const hint = phone.getByText('I tasti di Safari spariscono')
    await expect(hint).toBeVisible()
    await phone.getByRole('button', { name: 'Chiudi l’avviso' }).tap()
    await expect(hint).toHaveCount(0)
    await phone.reload()
    await expect(phone.locator('#messaggio')).toBeEnabled()
    await expect(hint).toHaveCount(0)

    await phone.evaluate((past) => localStorage.setItem('lume-home-hint', String(past)), Date.now() - 31 * 86_400_000)
    await phone.reload()
    await expect(hint).toBeVisible()
  } finally {
    await browser.close()
  }
})
