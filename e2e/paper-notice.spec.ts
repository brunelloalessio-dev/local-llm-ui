// A payment notice with its pagoPA code: on the Mac the sum comes from the code, exact, and the notice code can be copied.
import { existsSync } from 'node:fs'
import { resolve } from 'node:path'
import type { Page } from '@playwright/test'
import { qrDrawing } from '../src/shared/qr'
import { expect, test } from './app'

/** Only the Mac reads the codes: elsewhere the paper is read as before. */
const READS = existsSync(resolve(__dirname, '../build/native/vision-helper'))
const NOTICE = '302000000000000001'

/** A made-up notice, tilted as a photo is, with a real code on it. @param window the window that draws @returns a PNG */
async function noticePhoto(window: Page): Promise<Buffer> {
  const { lato, tracciato } = qrDrawing(`PAGOPA|002|${NOTICE}|01234567890|8742`)
  const data = await window.evaluate(
    ({ side, path }) => {
      const canvas = Object.assign(document.createElement('canvas'), { width: 900, height: 1200 })
      const pen = canvas.getContext('2d')!
      pen.fillStyle = '#fbfaf5'
      pen.fillRect(0, 0, 900, 1200)
      pen.rotate(0.03)
      pen.fillStyle = '#1b1b1b'
      pen.font = '38px Helvetica, Arial, sans-serif'
      const lines = ['COMUNE DI PROVA', 'Avviso di pagamento', 'Tassa rifiuti', 'Importo 87,42']
      lines.forEach((line, index) => pen.fillText(line, 80, 100 + index * 62))
      pen.translate(500, 700)
      pen.scale(260 / side, 260 / side)
      pen.fill(new Path2D(path))
      return canvas.toDataURL('image/png').split(',')[1]
    },
    { side: lato, path: tracciato }
  )
  return Buffer.from(data, 'base64')
}

test('the sum of a payment notice is the one of its code, whatever the model read', async ({ fioca }) => {
  test.skip(!READS, 'the codes are read by the Mac')
  const { window, ollama } = fioca
  await expect(window.locator('#messaggio')).toBeEnabled()
  const facts = {
    nome: 'Avviso di pagamento',
    mittente: 'Comune di Prova',
    dice: 'Il Comune chiede la tassa sui rifiuti.',
    da_fare: 'Pagare.',
    parole_data: '',
    giorno: '',
    importo: '81,42'
  }
  ollama.chores.push('{"tipo":"bolletta"}', JSON.stringify(facts))
  const chooser = window.waitForEvent('filechooser')
  await window.getByRole('button', { name: 'Fotografa una carta' }).click()
  await (await chooser).setFiles({ name: 'avviso.png', mimeType: 'image/png', buffer: await noticePhoto(window) })
  const card = window.getByRole('region', { name: 'Avviso di pagamento' })
  await expect(card.getByLabel('Importo in euro')).toHaveValue('87,42')
  await expect(card.getByText('Importo preso dal codice QR pagoPA.')).toBeVisible()
  await expect(card.getByText('Letto in due modi. Qual è giusto?')).toHaveCount(0)
  await expect(card.getByText('3020 0000 0000 0000 01')).toBeVisible()
  await expect(card.getByText('01234567890')).toBeVisible()
  if (process.env.SHOT) await card.screenshot({ path: `${process.env.SHOT}/paper-notice.png` })
  await card.getByRole('button', { name: 'Copia il codice avviso' }).click()
  await expect(card.getByRole('button', { name: 'Copiato' })).toBeVisible()

  // Another sum written by hand is not the one of the code: the card says so, also once kept.
  await card.getByLabel('Importo in euro').fill('50,00')
  await expect(card.getByText('Questo codice avviso è per 87,42 euro.')).toBeVisible()
  await expect(card.getByText('Importo preso dal codice QR pagoPA.')).toHaveCount(0)
  await card.getByRole('button', { name: 'Metti nel progetto' }).click()
  await card.getByRole('button', { name: 'Metti', exact: true }).click()
  await expect(card.getByText(/è nel progetto/)).toBeVisible()
  await window.reload()
  await expect(card.getByText('Questo codice avviso è per 87,42 euro.')).toBeVisible()
})
