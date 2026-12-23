// «Controlla il contratto»: the card with the words of the contract, which open the document at their page.
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { devices, webkit } from '@playwright/test'
import { expect, skipNews, test } from './app'
import { writePdf } from './model/real'

const PAGES = [
  [
    'Contratto di abbonamento alla palestra',
    'Il contratto dura dodici mesi dal 1 marzo 2026.',
    'Quota tessera 35,00 euro.'
  ],
  ['Il contratto si rinnova tacitamente per uguale periodo.', 'La disdetta va inviata 60 giorni prima.']
]

test('a contract is checked, and each thing opens its page', async ({ fioca }) => {
  const { window, ollama, address } = fioca
  await expect(window.locator('#messaggio')).toBeEnabled()
  const path = join(mkdtempSync(join(tmpdir(), 'fioca-contract-')), 'palestra contratto.pdf')
  await writePdf(path, PAGES)
  await window.getByRole('button', { name: 'Allega', exact: true }).click()
  const chooser = window.waitForEvent('filechooser')
  await window.getByRole('menuitem', { name: 'Documento', exact: true }).click()
  await (await chooser).setFiles(path)
  await expect(window.getByRole('button', { name: 'Scadenze', exact: true })).toBeVisible()
  ollama.chores.push(
    JSON.stringify({
      durata: [{ dice: 'Un anno dal 1 marzo 2026', parole: 'dura dodici mesi dal 1 marzo 2026' }],
      rinnovo: [{ dice: 'Si rinnova da solo', parole: 'si rinnova tacitamente per uguale periodo' }],
      disdetta: [{ dice: '60 giorni prima', parole: 'La disdetta va inviata 60 giorni prima' }],
      penali: [],
      costi: [{ dice: 'Assicurazione 20 euro', parole: 'assicurazione obbligatoria di 20 euro' }]
    })
  )
  await window.getByRole('button', { name: 'Controlla il contratto' }).click()
  const card = window.getByRole('region', { name: 'Controllo del contratto' })
  await expect(card.getByText('Si rinnova da solo')).toBeVisible()
  await expect(card.getByText('non c’è', { exact: true })).toHaveCount(1)
  // ! Words that are not in the contract are said to be so, and open nothing.
  await expect(card.getByText('Non ritrovo queste parole nel documento: controlla.')).toHaveCount(1)
  await expect(card.getByRole('button')).toHaveCount(3)
  if (process.env.SHOT) await card.screenshot({ path: `${process.env.SHOT}/contract.png` })
  await card.getByRole('button', { name: /si rinnova tacitamente/ }).click()
  const viewer = window.getByRole('dialog', { name: 'palestra contratto.pdf' })
  await expect(viewer).toBeVisible()
  await expect(viewer.getByRole('searchbox').or(viewer.getByRole('textbox')).first()).toHaveValue(
    'si rinnova tacitamente per uguale'
  )
  // The words are found on the page, not only written in the field.
  await expect(viewer.getByText('Nessun risultato')).toHaveCount(0)
  if (process.env.SHOT) await window.screenshot({ path: `${process.env.SHOT}/contract-open.png` })
  await window.keyboard.press('Escape')
  await window.keyboard.press('Escape')
  await expect(viewer).toHaveCount(0)

  const browser = await webkit.launch()
  try {
    const phone = await browser.newPage({ ...devices['iPhone 15'], serviceWorkers: 'block' })
    await skipNews(phone)
    await phone.goto(address)
    const there = phone.getByRole('region', { name: 'Controllo del contratto' })
    await expect(there.getByText('Si rinnova da solo')).toBeVisible()
    await there.scrollIntoViewIfNeeded()
    if (process.env.SHOT) await there.screenshot({ path: `${process.env.SHOT}/contract-phone.png` })
  } finally {
    await browser.close()
  }
})
