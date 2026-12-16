// The first start in English: the name, the two questions, the checklist and the first things to try.
import { expect, test } from './app'

test.use({ extra: { firstStart: true, language: 'en' } })

test('the questions, the checklist and the first tries speak English', async ({ fioca }) => {
  const { window } = fioca
  const next = window.getByRole('button', { name: 'Next' })
  // The first screen explains the name, with the English meaning of "fioca".
  const name = window.getByRole('dialog', { name: 'Why Fioca' })
  await expect(name.getByText('A dim light beats the dark.')).toBeVisible()
  await next.click()
  await expect(window.getByRole('dialog', { name: 'How long are chats kept?' })).toBeVisible()
  await next.click()
  await expect(window.getByRole('dialog', { name: 'Who can get in?' })).toBeVisible()
  // ! The answer already marked keeps the test copy off the home network: it is not changed.
  await window.getByRole('button', { name: 'Start' }).click()

  const checklist = window.getByRole('dialog', { name: 'Let’s set up Fioca' })
  await expect(checklist).toContainText('Ollama is running')
  await expect(checklist).toContainText('The model is missing')
  await checklist.getByRole('button', { name: 'finto:1b', exact: true }).click()
  await expect(checklist).toContainText('Model ready')
  await checklist.getByRole('button', { name: 'Test', exact: true }).click()
  await expect(checklist).toContainText('Test passed')
  await expect(checklist.getByRole('button', { name: 'Start writing' })).toBeVisible()
  await checklist.getByRole('button', { name: 'Close', exact: true }).click()
  await expect(checklist).toBeHidden()

  await window.getByRole('button', { name: 'First tries' }).click()
  const tries = window.getByRole('dialog', { name: 'First tries' })
  await expect(tries).toContainText('of 6 done')
  const row = tries.getByRole('listitem').filter({ hasText: 'Look up news on the web' })
  await row.getByRole('button', { name: 'Try', exact: true }).click()
  await expect(window.locator('#messaggio')).toHaveValue(/What is in the news today/)
  await expect(window.getByText('The request is written: press Enter.')).toBeVisible()
})
