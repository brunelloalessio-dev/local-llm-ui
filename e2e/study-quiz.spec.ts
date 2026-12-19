// «Quiz me» on study cards: an answer written in the card is checked against the card, without the model.
import { expect, test } from './app'

test.use({
  extra: {
    chats: [
      {
        id: 'storia',
        title: 'Storia moderna',
        question: 'Fammi delle schede sugli appunti',
        daysAgo: 0,
        answer: {
          studyCards: [
            { question: 'Cosa chiuse la pace di Westfalia?', answer: 'La guerra dei Trent’anni, nel 1648.' },
            { question: 'Chi firmò la pace?', answer: 'L’imperatore, la Francia e la Svezia.' }
          ]
        }
      }
    ]
  }
})

test('a written answer is corrected with what was missing, and the next card starts empty', async ({ fioca }) => {
  const { window, ollama } = fioca
  await window
    .getByRole('button', { name: /Storia moderna/ })
    .first()
    .click()
  await expect(window.getByText('Cosa chiuse la pace di Westfalia?')).toBeVisible()
  await window.getByRole('textbox', { name: 'Scrivi la tua risposta, se vuoi' }).fill('La guerra dei trent’anni')
  await window.getByRole('button', { name: 'Correggi' }).click()
  await expect(window.getByText('Mancava: 1648')).toBeVisible()
  await expect(window.getByText('La guerra dei Trent’anni, nel 1648.')).toBeVisible()
  await window.getByRole('button', { name: 'Da ripassare' }).click()
  await expect(window.getByText('Chi firmò la pace?')).toBeVisible()
  await expect(window.getByRole('textbox', { name: 'Scrivi la tua risposta, se vuoi' })).toHaveValue('')
  // Without a written answer the card shows the answer as before.
  await expect(window.getByRole('button', { name: 'Mostra la risposta' })).toBeVisible()
  // The check is done here: nothing went to the model.
  expect(ollama.questions).toHaveLength(0)
})
