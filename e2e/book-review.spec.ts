// The review of a book, a chapter a day: the lines open the book, the cards reach «Carte di oggi», and only they do.
import { devices, webkit } from '@playwright/test'
import { expect, skipNews, test } from './app'

const more = 'Altre parole del libro, per fare un capitolo abbastanza lungo da studiare. '.repeat(8)
const TEXT =
  'Libro: «Storia», di Prova.\nCapitoli: 1) La crisi; 2) La Restaurazione\n\n' +
  `[capitolo 1]\nLa crisi\n\nNel 1788 il raccolto andò male e il pane costava troppo. ${more}\n\n` +
  `[capitolo 2]\nLa Restaurazione\n\nA Vienna le potenze ridisegnarono l’Europa. ${more}`

test.use({
  extra: {
    settings: {
      quaderni: [
        { id: 'personale', nome: 'Personale', nota: '' },
        { id: 'scuola', nome: 'Scuola', nota: '' }
      ]
    },
    projectDocuments: [
      { project: 'scuola', name: 'Storia moderna.epub', text: TEXT },
      { project: 'scuola', name: 'orario.txt', text: 'Lunedì storia.' }
    ]
  }
})

test('the chapter of today is read, its cards are studied, and the next is for tomorrow', async ({ fioca }) => {
  const { window, ollama, address } = fioca
  await expect(window.locator('#messaggio')).toBeEnabled()
  ollama.chores.push(
    JSON.stringify({
      righe: [
        { testo: 'Nel 1788 il raccolto fu cattivo.', parole: 'Nel 1788 il raccolto andò male' },
        { testo: 'Il re fuggì a Varennes.', parole: 'il re fuggì a Varennes nella notte' }
      ],
      schede: [
        {
          domanda: 'Perché il pane costava troppo?',
          risposta: 'Per il raccolto andato male',
          parole: 'il raccolto andò male e il pane costava troppo'
        }
      ],
      mappa: [{ da: 'Raccolto', a: 'Pane costava troppo' }]
    })
  )
  await window.getByRole('button', { name: 'Azioni del progetto Scuola' }).click()
  await window.getByRole('menuitem', { name: 'Documenti…' }).click()
  const documents = window.getByRole('dialog', { name: 'Documenti di Scuola' })
  // Only the book has chapters.
  await expect(documents.getByRole('button', { name: /^Ripassa/ })).toHaveCount(1)
  await documents.getByRole('button', { name: /^Ripassa/ }).click()
  const sheet = window.getByRole('dialog', { name: 'Ripasso: Storia moderna' })
  await expect(sheet.getByText('Oggi · capitolo 1 di 2')).toBeVisible()
  await expect(sheet.getByText('Nel 1788 il raccolto fu cattivo.')).toBeVisible()
  await expect(sheet.getByText('Il re fuggì a Varennes.')).toHaveCount(0)
  await expect(sheet.locator('svg[id^="diagram-"]')).toBeVisible()
  await expect(sheet.getByText('Leggo il capitolo…')).toHaveCount(0)
  if (process.env.SHOT) await window.screenshot({ path: `${process.env.SHOT}/review.png` })

  // A line opens the book at its words.
  await sheet.getByRole('button', { name: 'Apri il libro dove dice: Nel 1788 il raccolto fu cattivo.' }).click()
  const viewer = window.getByRole('dialog', { name: 'Storia moderna.epub' })
  await expect(viewer.getByText('1 di 1')).toBeVisible()
  await window.keyboard.press('Escape')
  await window.keyboard.press('Escape')
  await expect(viewer).toHaveCount(0)

  await sheet.getByRole('button', { name: '1 scheda da oggi' }).click()
  await expect(sheet.getByText('Il prossimo capitolo è per domani.')).toBeVisible()
  await sheet.getByRole('button', { name: 'Apri le carte di oggi' }).click()
  const cards = window.getByRole('dialog', { name: 'Carte di oggi' })
  await expect(cards.getByText('Perché il pane costava troppo?')).toBeVisible()
  await expect(cards.getByText('Dalla chat «Ripasso: Storia moderna»')).toBeVisible()
  await window.keyboard.press('Escape')

  // Opened again the same day, nothing is asked of the model: the chapter is the one just done.
  const asked = ollama.questions.length
  await window.getByRole('button', { name: 'Azioni del progetto Scuola' }).click()
  await window.getByRole('menuitem', { name: 'Documenti…' }).click()
  await documents.getByRole('button', { name: /^Ripassa/ }).click()
  await expect(sheet.getByText('Oggi · capitolo 1 di 2')).toBeVisible()
  await expect(sheet.getByText('Il prossimo capitolo è per domani.')).toBeVisible()
  // Going on by hand waits for the button.
  await sheet.getByRole('button', { name: 'Vai già al prossimo' }).click()
  await expect(sheet.getByText('La Restaurazione')).toBeVisible()
  await expect(sheet.getByRole('button', { name: 'Prepara il capitolo' })).toBeVisible()
  expect(ollama.questions.length).toBe(asked)
  await window.keyboard.press('Escape')

  // The phone has the cards, but neither the review nor what the book says.
  const browser = await webkit.launch()
  try {
    const phone = await browser.newPage({ ...devices['iPhone 15'], serviceWorkers: 'block' })
    await skipNews(phone)
    await phone.goto(address)
    const state = await phone.evaluate(async () =>
      (
        await Promise.all(['/api/state', '/api/project-documents'].map(async (path) => (await fetch(path)).text()))
      ).join()
    )
    expect(state).toContain('Perché il pane costava troppo?')
    expect(state).not.toContain('il raccolto fu cattivo')
  } finally {
    await browser.close()
  }
})
