// A business card read by the model: the card to correct, the check of the number, and the .vcf file.
import { readFileSync } from 'node:fs'
import { expect, test } from './app'

test('a contact is corrected on its card and downloaded', async ({ fioca }) => {
  const { app, window, ollama } = fioca
  ollama.replies.push(
    'Ecco il biglietto.\n\n```contatto\n{"nome":"Ana Verdi","azienda":"Tende Srl","telefono":"333 1234567","email":"anna@tende"}\n```'
  )
  await expect(window.locator('#messaggio')).toBeEnabled()
  await window.locator('#messaggio').fill('Salvami questo contatto')
  await window.getByRole('button', { name: 'Invia' }).click()
  const card = window.getByRole('region', { name: 'Contatto' })
  await expect(card.getByText('Numero valido: +39 333 123 4567')).toBeVisible()
  await expect(card.getByText('Questo indirizzo non sembra scritto bene.')).toBeVisible()
  await expect(card.getByLabel('Ruolo')).toHaveCount(0)
  await card.getByLabel('Nome').fill('Anna Verdi')
  await card.getByLabel('Email').fill('anna@tende.it')
  await expect(card.getByText('Questo indirizzo non sembra scritto bene.')).toHaveCount(0)
  if (process.env.SHOT) await window.screenshot({ path: `${process.env.SHOT}/contact.png` })
  await card.getByLabel('Telefono').fill('333 12')
  await expect(card.getByText('Questo numero non può esistere: controllalo.')).toBeVisible()
  await card.getByLabel('Telefono').fill('333 1234567')

  // The window saves where the system says: here, straight to a file of the test.
  const target = test.info().outputPath('contatto.vcf')
  await app.evaluate(({ session }, path) => {
    session.defaultSession.once('will-download', (_event, item) => item.setSavePath(path))
  }, target)
  await card.getByRole('button', { name: 'Scarica contatto' }).click()
  await expect
    .poll(() => {
      try {
        return readFileSync(target, 'utf8')
      } catch {
        return ''
      }
    })
    .toContain('END:VCARD')
  const file = readFileSync(target, 'utf8')
  expect(file).toContain('N:Verdi;Anna;;;')
  expect(file).toContain('TEL;TYPE=CELL:333 1234567')

  // Dragging the same button hands a real file to the computer, instead of the words of the button.
  await app.evaluate(({ BrowserWindow }) => {
    // A real drag would wait for a mouse: the test keeps the path it was asked to start with.
    BrowserWindow.getAllWindows().forEach((win) => {
      win.webContents.startDrag = (item) => void Object.assign(globalThis, { dragged: item.file })
    })
  })
  await card.getByRole('button', { name: 'Scarica contatto' }).dispatchEvent('dragstart')
  const dragged = () => app.evaluate(() => (globalThis as { dragged?: string }).dragged ?? '')
  await expect.poll(dragged).toMatch(/Anna Verdi\.vcf$/)
  expect(readFileSync(await dragged(), 'utf8')).toContain('END:VCARD')
})
