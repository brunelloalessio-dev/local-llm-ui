// External tools from end to end: add a program, switch its function on, and say yes to a call.
import { resolve } from 'node:path'
import { expect, test } from './app'

test('a program is added and its call runs only after a yes', async ({ fioca }) => {
  const { window, ollama } = fioca
  await window.getByRole('button', { name: 'Impostazioni' }).first().click()
  await window.getByRole('button', { name: 'Strumenti' }).click()
  await window.getByLabel('Nome').fill('Note')
  await window.getByLabel('Comando').fill(`node "${resolve(__dirname, '../test/fakeMcpServer.mjs')}"`)
  await window.getByLabel('Comando').press('Enter')
  await window.getByText('cerca_note').click()
  await expect(window.getByRole('switch', { name: /cerca_note/ })).toBeChecked()
  await window.getByRole('button', { name: 'Chiudi', exact: true }).click()

  ollama.replies.push({ tool: 'mcp_1_cerca_note', args: { testo: 'caldaia' } }, 'A ottobre.')
  const box = window.getByRole('textbox', { name: 'Messaggio' })
  await box.fill('Quando controllo la caldaia?')
  await box.press('Enter')
  await expect(window.getByText('Fioca vuole usare «cerca_note» (Note)')).toBeVisible()
  await window.getByRole('button', { name: 'Consenti', exact: true }).click()
  await expect(window.getByText('A ottobre.', { exact: true })).toBeVisible()
  await expect(window.getByText('Ho usato: cerca_note (Note)').first()).toBeVisible()
  expect(ollama.contexts.at(-1)).toContain('la caldaia si controlla a ottobre')

  // With Web on the same call asks again, and offers to switch Web off first.
  const web = window.getByRole('button', { name: 'Ricerca web' })
  await web.click()
  ollama.replies.push({ tool: 'mcp_1_cerca_note', args: { testo: 'revisione' } })
  await box.fill('E la prossima revisione?')
  await box.press('Enter')
  await expect(window.getByText('Web è acceso: quello che leggo può finire in una ricerca.')).toBeVisible()
  // The answer goes on after the click: the button must be off already, not only at the end.
  ollama.hold('A maggio')
  await window.getByRole('button', { name: 'Stacca il Web e usa' }).click()
  await expect(window.getByText('A maggio')).toBeVisible()
  await expect(web).toHaveAttribute('aria-pressed', 'false')
})
