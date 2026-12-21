// The letter card with the real model: a cancellation asked in a few words, and one that starts from a contract.
import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, test } from '../app'
import { ask, attach, newChat, realSettings } from './real'

test.use({ extra: { settings: realSettings() } })

test('a letter asked in a few words leaves empty what nobody said', async ({ fioca }) => {
  const { window } = fioca
  await newChat(window)
  await ask(window, 'Scrivi la disdetta della palestra Corpo Libero, sono Mario Rossi')
  const card = window.getByRole('region', { name: 'Lettera' })
  await expect(card).toHaveCount(1)
  await expect(card.getByLabel('Destinatario')).toHaveValue(/Corpo Libero/)
  // No street, no postcode, no number, no placeholder: none was given.
  await expect(card.getByLabel('Destinatario')).not.toHaveValue(/\d|\[|\bvia\b/i)
  await expect(card.getByLabel('Mittente')).not.toHaveValue(/\d|\[|\bvia\b/i)
  await expect(card.getByLabel('Testo')).not.toHaveValue(/\[|\d{5}/)
  await expect(card.getByLabel('Testo')).toHaveValue(/disdetta|recesso|recedere/i)
  await expect(card.getByText('Fioca non lo inventa')).toBeVisible()
})

test('a letter from a contract takes its addresses and number, and Fioca works out the last day', async ({ fioca }) => {
  const { window } = fioca
  const path = join(mkdtempSync(join(tmpdir(), 'fioca-model-')), 'contratto-internet.txt')
  writeFileSync(
    path,
    'Contratto n. TL-448120 tra Linea Chiara S.p.A., Via dei Mille 40, 10123 Torino, e il cliente Mario Rossi,\n' +
      'Via Garibaldi 8, 20121 Milano. Servizio internet casa, 29,90 euro al mese.\n' +
      'Il contratto scade il 15/06/2027. La disdetta va mandata con raccomandata con preavviso di 30 giorni.'
  )
  await newChat(window)
  await attach(window, 'Documento', [path])
  await expect(window.getByText('contratto-internet.txt')).toBeVisible()
  await ask(window, 'Scrivi la lettera di disdetta di questo contratto')
  const card = window.getByRole('region', { name: 'Lettera' })
  await expect(card.getByLabel('Destinatario')).toHaveValue(/Linea Chiara[\s\S]*Via dei Mille[\s\S]*10123 Torino/)
  await expect(card.getByLabel('Mittente')).toHaveValue('Mario Rossi\nVia Garibaldi 8\n20121 Milano')
  await expect(card.getByLabel('Luogo')).toHaveValue('Milano')
  const [subject, body] = [await card.getByLabel('Oggetto').inputValue(), await card.getByLabel('Testo').inputValue()]
  expect(`${subject}\n${body}`).toContain('TL-448120')
  await expect(card.getByText(/^Da mandare entro il 16 maggio 2027/)).toBeVisible()
})
