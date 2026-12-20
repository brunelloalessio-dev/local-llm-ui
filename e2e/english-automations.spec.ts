// The automations in English: the list, a ready-made one and the form of a new one.
import { expect, test } from './app'

test.use({ extra: { language: 'en' } })

test('the sheet of the automations is in English', async ({ fioca }) => {
  const { window } = fioca
  await window.getByRole('button', { name: 'Automations' }).click()
  const sheet = window.getByRole('dialog')
  await expect(sheet.getByText('They run while the computer is on and Fioca is open.')).toBeVisible()
  // The digest is saved with an Italian name and shown in English.
  await expect(sheet.getByRole('button', { name: /Morning digest Off/ })).toBeVisible()

  await sheet.getByRole('button', { name: /^Add a ready-made one/ }).click()
  await sheet.getByRole('button', { name: 'Switch on “My week”' }).click()
  await expect(sheet.getByRole('button', { name: /07:00 My week .* · every Monday/ })).toBeVisible()

  await sheet.getByRole('button', { name: 'Light a new one' }).click()
  await sheet.getByRole('button', { name: 'Save', exact: true }).click()
  await expect(sheet.getByText('It needs a name, the request')).toBeVisible()
  await expect(sheet.getByRole('button', { name: 'Sunday' })).toBeVisible()
  await expect(sheet.getByRole('button', { name: /^Kind of answer: Chat/ })).toBeVisible()
  await expect(sheet.getByRole('checkbox', { name: 'Search the web' })).toBeChecked()
  await expect(sheet.getByRole('button', { name: 'Save and try' })).toBeVisible()
})

test('the digest asks in English and names its chat in English', async ({ fioca }) => {
  const { window, ollama } = fioca
  await expect(window.getByText('Una lente raccoglie la luce')).toBeVisible()
  const result = await window.evaluate(async () => {
    const lume = (globalThis as any).lume
    await lume.saveSettings({ defaultModel: 'finto:1b' })
    return lume.provaAutomazione('digest')
  })
  expect(result.ok).toBe(true)
  await expect.poll(() => ollama.questions.join('\n')).toContain('Give me the digest of today’s news')
  await expect(window.getByText(/^Digest of \d\d\/\d\d$/).first()).toBeVisible()
})

test('an automation can start before an event of the Calendar', async ({ fioca }) => {
  const { window } = fioca
  await window.getByRole('button', { name: 'Automations' }).click()
  const sheet = window.getByRole('dialog')
  await sheet.getByRole('button', { name: 'Light a new one' }).click()
  await sheet.getByRole('button', { name: 'Before an event' }).click()
  await expect(sheet.getByText('Web search stays off.')).toBeVisible()
  await expect(sheet.getByRole('button', { name: 'Sunday' })).toBeHidden()
  await expect(sheet.getByRole('textbox', { name: 'What it should ask' })).toHaveValue(/five-line card/)
  await sheet.getByRole('button', { name: '30 minutes before' }).click()
  await sheet.getByRole('textbox', { name: 'Name' }).fill('Before meetings')
  await sheet.getByRole('button', { name: 'Save', exact: true }).click()
  await expect(sheet.getByText('30 minutes before each Calendar event')).toBeVisible()
})
