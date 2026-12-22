// A mail drafted by the model: corrected on its card and opened in the mail program, never sent.
import { expect, test } from './app'

test('the reply to a saved mail is corrected and opened in the mail program', async ({ fioca }) => {
  const { app, window, ollama } = fioca
  // ! The mail program of whoever runs the tests is never opened.
  await app.evaluate(({ shell }) => {
    const seen: string[] = []
    ;(globalThis as any).opened = seen
    shell.openExternal = async (url: string) => void seen.push(url)
  })
  await expect(window.locator('#messaggio')).toBeEnabled()
  await window.getByRole('button', { name: 'Allega' }).click()
  const chooser = window.waitForEvent('filechooser')
  await window.getByRole('menuitem', { name: 'Documento', exact: true }).click()
  await (
    await chooser
  ).setFiles({
    name: 'preventivo.eml',
    mimeType: 'message/rfc822',
    buffer: Buffer.from('From: Anna Verdi <anna@esempio.it>\nSubject: Preventivo\n\nLe va bene la misura?')
  })
  ollama.replies.push(
    'Ecco la bozza.\n\n```mail\n{"a":"Anna Verdi <anna@esempio.it>","oggetto":"Re: Preventivo","testo":"Gentile Anna,\\nva bene."}\n```'
  )
  await window.getByRole('button', { name: 'Rispondi', exact: true }).click()
  const card = window.getByRole('region', { name: 'Bozza di mail' })
  await expect(card.getByLabel('A', { exact: true })).toHaveValue('anna@esempio.it')
  await card.getByLabel('Testo').fill('Gentile Anna,\nperché no?')
  await card.getByLabel('A', { exact: true }).fill('anna@esempio.it, marco')
  await expect(card.getByText('Questo indirizzo non sembra scritto bene.')).toBeVisible()
  await card.getByLabel('A', { exact: true }).fill('anna@esempio.it')
  if (process.env.SHOT) await window.screenshot({ path: `${process.env.SHOT}/mail.png` })
  await card.getByRole('button', { name: /^Apri/ }).click()
  await expect(card.getByText('Aperta nel programma di posta')).toBeVisible()
  expect(await app.evaluate(() => (globalThis as any).opened)).toEqual([
    'mailto:anna@esempio.it?subject=Re%3A%20Preventivo&body=Gentile%20Anna%2C%0D%0Aperch%C3%A9%20no%3F'
  ])
})
