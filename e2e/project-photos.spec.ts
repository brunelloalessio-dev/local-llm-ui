// From the phone a sheet of paper is photographed and its text becomes a document of the project. The text is read by
// the real Vision helper, so the test runs only where that is built (a Mac).
import { existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { devices, webkit } from '@playwright/test'
import { expect, skipNews, test } from './app'

test.use({
  extra: {
    settings: {
      quaderni: [
        { id: 'personale', nome: 'Personale', nota: '' },
        { id: 'casa', nome: 'Casa', nota: '' }
      ]
    }
  }
})

test('a sheet photographed from the phone is listed among the documents', async ({ fioca }) => {
  test.skip(!existsSync(resolve(__dirname, '../build/native/vision-helper')), 'needs the Vision helper of the Mac')
  const browser = await webkit.launch()
  try {
    const phone = await browser.newPage({ ...devices['iPhone 15'], serviceWorkers: 'block' })
    await skipNews(phone)
    await phone.goto(fioca.address)
    // A made-up bill, drawn here as a camera would give it.
    const picture = await phone.evaluate(() => {
      const canvas = Object.assign(document.createElement('canvas'), { width: 1500, height: 2000 })
      const ink = canvas.getContext('2d')!
      ink.fillStyle = 'white'
      ink.fillRect(0, 0, 1500, 2000)
      ink.fillStyle = 'black'
      ink.font = '72px Helvetica'
      ink.fillText('Bolletta della luce', 120, 240)
      ink.fillText('Totale da pagare 84,20 euro', 120, 420)
      return canvas.toDataURL('image/jpeg').split(',')[1]
    })
    await phone.getByRole('button', { name: 'Conversazioni', exact: true }).tap()
    await phone.getByRole('button', { name: 'Azioni del progetto Casa' }).tap()
    await phone.getByRole('menuitem', { name: 'Documenti…' }).tap()
    const sheet = phone.getByRole('dialog')
    const chooser = phone.waitForEvent('filechooser')
    await sheet.getByRole('button', { name: 'Fotografa un foglio…' }).tap()
    await (
      await chooser
    ).setFiles({ name: 'IMG_1.jpg', mimeType: 'image/jpeg', buffer: Buffer.from(picture, 'base64') })
    // The Mac loads its reader the first time: some seconds, more when it is busy.
    await expect(sheet.getByRole('status')).toContainText(/Aggiunto «Bolletta della luce \(foto, .+\)»\./, {
      timeout: 45_000
    })
    await expect(sheet.getByRole('listitem')).toContainText('Bolletta della luce')
    if (process.env.SHOT) await phone.screenshot({ path: `${process.env.SHOT}/project-photo.png` })
    // The phone adds, and does not remove.
    await expect(sheet.getByRole('button', { name: /^Togli/ })).toHaveCount(0)
  } finally {
    await browser.close()
  }
})
