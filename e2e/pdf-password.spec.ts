// A PDF locked by a password: asked where it is attached, where it is opened again and where it goes in a project, and
// kept nowhere.
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { PDFDocument, StandardFonts } from '@cantoo/pdf-lib'
import { devices, webkit, type Page } from '@playwright/test'
import { expect, skipNews, test } from './app'
import { FAKE_REPLY } from './fakeOllama'

const PASSWORD = 'Zafferano-91'

/** A PDF made up here that opens only with `PASSWORD`. */
async function locked(): Promise<Buffer> {
  const pdf = await PDFDocument.create()
  pdf.addPage([420, 595]).drawText('Busta paga di marzo: 1.640,00 euro', {
    x: 30,
    y: 500,
    font: await pdf.embedFont(StandardFonts.Helvetica)
  })
  pdf.encrypt({ userPassword: PASSWORD, ownerPassword: 'chi-lo-ha-fatto' })
  return Buffer.from(await pdf.save())
}

/** Every file under a folder, as one text. */
const everything = (folder: string): string =>
  readdirSync(folder, { recursive: true, encoding: 'utf8' })
    .map((name) => join(folder, name))
    // Chromium leaves links that point nowhere.
    .filter((path) => existsSync(path) && statSync(path).isFile())
    .map((path) => {
      try {
        return readFileSync(path, 'latin1')
      } catch {
        // On Windows Chromium keeps some files of its own shut while it runs.
        return ''
      }
    })
    .join('\n')

const sheetOf = (page: Page) => page.getByRole('dialog', { name: 'Questo PDF ha una password' })

test('a locked PDF asks for its password, says when it is wrong, and keeps it nowhere', async ({ fioca }) => {
  const { app, window, ollama } = fioca
  const folder = mkdtempSync(join(tmpdir(), 'lume-e2e-locked-'))
  const file = join(folder, 'busta.pdf')
  writeFileSync(file, await locked())
  const sheet = sheetOf(window)
  const field = sheet.getByLabel('Password del PDF')
  const attach = async () => {
    await window.getByRole('button', { name: 'Allega' }).click()
    const chooser = window.waitForEvent('filechooser')
    await window.getByRole('menuitem', { name: 'Documento', exact: true }).click()
    await (await chooser).setFiles(file)
  }
  try {
    await expect(window.locator('#messaggio')).toBeEnabled()
    // Left closed, it is not attached and the reason is said.
    await attach()
    await expect(field).toBeFocused()
    if (process.env.SHOT) await window.screenshot({ path: `${process.env.SHOT}/password.png` })
    await window.keyboard.press('Escape')
    await expect(sheet).toHaveCount(0)
    await expect(window.getByText('Il PDF ha una password: senza, non posso leggerlo.')).toBeVisible()

    await attach()
    await field.fill('sbagliata')
    await field.press('Enter')
    await expect(sheet.getByRole('alert')).toHaveText('Non è questa. Riprova.')
    if (process.env.SHOT) await window.screenshot({ path: `${process.env.SHOT}/password-wrong.png` })
    await expect(field).toHaveValue('')
    await field.fill(PASSWORD)
    await field.press('Enter')
    await expect(sheet).toHaveCount(0)
    await expect(window.getByText('busta.pdf')).toBeVisible()
    await window.locator('#messaggio').fill('Quanto prendo?')
    await window.getByRole('button', { name: 'Invia' }).click()
    await expect(window.getByText(FAKE_REPLY)).toBeVisible()
    expect(ollama.contexts.at(-1)).toContain('1.640,00 euro')

    // It was forgotten: the pages ask for it again, and without it there is the text.
    await window.getByRole('button', { name: 'busta.pdf', exact: true }).click()
    const viewer = window.getByRole('dialog', { name: 'busta.pdf' })
    await field.fill(PASSWORD)
    await field.press('Enter')
    await expect
      .poll(() => viewer.locator('canvas').evaluate((page: HTMLCanvasElement) => page.width))
      .toBeGreaterThan(1000)
    await window.keyboard.press('Escape')
    await window.getByRole('button', { name: 'busta.pdf', exact: true }).click()
    await sheet.getByRole('button', { name: 'Lascia stare' }).click()
    await expect(viewer.getByText('Senza password non vedi le pagine')).toBeVisible()
    await expect(viewer.getByText('1.640,00 euro')).toBeVisible()
    await window.keyboard.press('Escape')

    const data = await app.evaluate(({ app: electron }) => electron.getPath('userData'))
    await window.waitForTimeout(600)
    expect(everything(data)).not.toContain(PASSWORD)
    expect(ollama.contexts.join('\n') + ollama.systems.join('\n')).not.toContain(PASSWORD)
  } finally {
    rmSync(folder, { recursive: true, force: true })
  }
})

test('a project asks for it too, and the file left closed is named', async ({ fioca }) => {
  const { app, window } = fioca
  const folder = mkdtempSync(join(tmpdir(), 'lume-e2e-locked-'))
  const paths = ['aperta.pdf', 'chiusa.pdf'].map((name) => join(folder, name))
  for (const path of paths) writeFileSync(path, await locked())
  try {
    await expect(window.locator('#messaggio')).toBeEnabled()
    const project = await window.evaluate(async () => {
      const lume = (globalThis as any).lume
      const { settings } = await lume.getState()
      const mine = { ...settings.quaderni[0], id: 'casa', nome: 'Casa', nota: '' }
      await lume.saveSettings({ quaderni: [...settings.quaderni, mine] })
      return mine.id as string
    })
    await app.evaluate(({ dialog }, filePaths) => {
      dialog.showOpenDialog = (async () => ({ canceled: false, filePaths })) as typeof dialog.showOpenDialog
    }, paths)
    const added = window.evaluate((id) => (globalThis as any).lume.projectDocs.add(id), project)
    const sheet = sheetOf(window)
    await expect(sheet.getByText('aperta.pdf')).toBeVisible()
    await sheet.getByLabel('Password del PDF').fill(PASSWORD)
    await sheet.getByRole('button', { name: 'Apri' }).click()
    await expect(sheet.getByText('chiusa.pdf')).toBeVisible()
    await sheet.getByRole('button', { name: 'Lascia stare' }).click()
    expect(await added).toEqual({ ok: true, notes: ['«chiusa.pdf» ha una password e non è stato aggiunto.'] })
    const text = await window.evaluate((id) => (globalThis as any).lume.projectDocs.read(id, 'aperta.pdf'), project)
    expect(text).toContain('Busta paga di marzo')
  } finally {
    rmSync(folder, { recursive: true, force: true })
  }
})

test('on the phone the PDF is opened there, and the password never leaves it', async ({ fioca }) => {
  const browser = await webkit.launch()
  try {
    const phone = await browser.newPage({ ...devices['iPhone 15'], serviceWorkers: 'block' })
    const sent: string[] = []
    phone.on('request', (request) => sent.push(request.url() + (request.postData() ?? '')))
    await skipNews(phone)
    await phone.goto(fioca.address)
    await expect(phone.locator('#messaggio')).toBeEnabled()
    await phone.getByRole('button', { name: 'Allega' }).tap()
    const chooser = phone.waitForEvent('filechooser')
    await phone.getByRole('menuitem', { name: 'Documento', exact: true }).tap()
    await (await chooser).setFiles({ name: 'busta.pdf', mimeType: 'application/pdf', buffer: await locked() })
    const sheet = sheetOf(phone)
    await sheet.getByLabel('Password del PDF').fill(PASSWORD)
    if (process.env.SHOT) await phone.screenshot({ path: `${process.env.SHOT}/password-phone.png` })
    await sheet.getByRole('button', { name: 'Apri' }).tap()
    await expect(phone.getByText('busta.pdf')).toBeVisible()
    await phone.locator('#messaggio').fill('Quanto prendo?')
    await phone.getByRole('button', { name: 'Invia' }).tap()
    await expect(phone.getByText(FAKE_REPLY)).toBeVisible()
    expect(fioca.ollama.contexts.at(-1)).toContain('1.640,00 euro')
    expect(sent.join('\n')).not.toContain(PASSWORD)
  } finally {
    await browser.close()
  }
})
