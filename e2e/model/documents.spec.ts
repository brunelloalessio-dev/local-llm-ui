// The real model with files: study cards, pages cited, two spreadsheets compared, a PDF to sign, photos in a PDF,
// a long chat that is summarised by itself. The numbers are those of the manual trials (`piano/prove.md`).
import { mkdtempSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { PDFDocument } from '@cantoo/pdf-lib'
import { makeXlsx } from '../../test/officeFiles'
import { expect, test } from '../app'
import { ask, attach, lastAnswer, MODEL, newChat, paperPhoto, realSettings, saveTo, writePdf } from './real'

test.use({ extra: { settings: realSettings() } })

/** @param name a file name @returns a path in a new temporary folder */
const temporary = (name: string) => join(mkdtempSync(join(tmpdir(), 'fioca-model-')), name)

const LIGHTHOUSE = [
  [
    'Il faro di Punta Alta',
    'Il faro fu costruito nel 1874 dall’ingegnere Pietro Salvi.'.replace('’', "'"),
    'La torre misura 41 metri e ha 214 gradini.'
  ],
  ['La luce', 'La lente di Fresnel arriva a 24 miglia nautiche.', 'Dal 1968 la luce si accende da sola.'],
  ['Oggi', 'Il faro si visita il sabato. Il biglietto costa 7 euro.']
]

test('23: study cards come from the document, and the wrong ones come back', async ({ fioca }) => {
  const { window } = fioca
  const path = temporary('faro.pdf')
  await writePdf(path, LIGHTHOUSE)
  await newChat(window)
  await attach(window, 'Documento', [path])
  await expect(window.getByText('faro.pdf')).toBeVisible()
  const saved = await ask(window, 'Fammi delle schede di studio su questo documento')
  const cards = saved.studyCards as { question: string; answer: string }[]
  expect(cards.length).toBeGreaterThanOrEqual(3)
  expect(JSON.stringify(cards)).toMatch(/1874|Salvi|214|41|24 miglia|1968|7 euro/)
  await expect(window.getByText(cards[0].question)).toBeVisible()
  for (let index = 0; index < cards.length; index += 1) {
    await window.getByRole('button', { name: 'Mostra la risposta' }).click()
    await window.getByRole('button', { name: index ? 'La sapevo' : 'Da ripassare', exact: true }).click()
  }
  await window.getByRole('button', { name: 'Ripassa quella sbagliata' }).click()
  await expect(window.getByText(cards[0].question)).toBeVisible()
})

test('26: with two PDFs a cited page opens the right one', async ({ fioca }) => {
  const { window } = fioca
  const [lighthouse, policy] = [temporary('faro.pdf'), temporary('polizza.pdf')]
  await writePdf(lighthouse, LIGHTHOUSE)
  await writePdf(policy, [
    ['Polizza casa', 'Condizioni generali.'],
    ['Franchigie', 'La franchigia per il furto e di 250 euro.']
  ])
  await newChat(window)
  await attach(window, 'Documento', [lighthouse, policy])
  await expect(window.getByText('polizza.pdf')).toBeVisible()
  await ask(window, 'Quant’è la franchigia per il furto nella polizza? Cita la pagina.')
  await window
    .getByRole('button', { name: /pagina 2/ })
    .first()
    .click()
  const viewer = window.getByRole('dialog')
  await expect(viewer.getByRole('heading', { name: 'polizza.pdf' })).toBeVisible()
})

test('93: two spreadsheets are compared by the program', async ({ fioca }) => {
  const { window } = fioca
  /** A spreadsheet with a name and an amount on every row. */
  const sheet = (rows: [string, number][]) =>
    makeXlsx(
      [['Voce', 'Importo'], ...rows]
        .map(
          (row) =>
            `<row>${row.map((cell) => (typeof cell === 'number' ? `<c><v>${cell}</v></c>` : `<c t="inlineStr"><is><t>${cell}</t></is></c>`)).join('')}</row>`
        )
        .join('')
    )
  const mimeType = 'application/octet-stream'
  await newChat(window)
  await attach(window, 'Documento', [
    { name: 'spese-ottobre.xlsx', mimeType, buffer: sheet([['Affitto', 700], ['Luce', 64], ['Gas', 38]]) } // prettier-ignore
  ])
  await attach(window, 'Documento', [
    { name: 'spese-novembre.xlsx', mimeType, buffer: sheet([['Affitto', 700], ['Luce', 81], ['Gas', 38], ['Internet', 29]]) } // prettier-ignore
  ])
  await expect(window.getByText('spese-novembre.xlsx')).toBeVisible()
  const saved = await ask(window, 'Cosa è cambiato tra questi due Excel?')
  expect(saved.traces?.some((trace) => trace.name === 'confronta_fogli')).toBe(true)
  expect(saved.content).toMatch(/64[\s\S]*81/)
  expect(saved.content).toContain('Internet')
})

test('117: «voglio firmarlo» brings the card to sign', async ({ fioca }) => {
  const { window } = fioca
  const path = temporary('contratto.pdf')
  await writePdf(path, [['Contratto di affitto'], ['Firma del conduttore: ______________']])
  await newChat(window)
  await attach(window, 'Documento', [path])
  await expect(window.getByText('contratto.pdf')).toBeVisible()
  await ask(window, 'voglio firmarlo')
  await window.getByRole('button', { name: 'Metti la firma' }).click()
  await expect(window.getByRole('img', { name: 'Disegna qui la firma' })).toBeVisible()
})

test('118: two photos, one upright and one lying down, become a numbered PDF', async ({ fioca }) => {
  const { app, window } = fioca
  const target = temporary('foto.pdf')
  await newChat(window)
  const [upright, lying] = [
    await paperPhoto(window, ['Pagina uno']),
    await paperPhoto(window, ['Pagina due'], { width: 1200, height: 900 })
  ]
  await attach(window, 'Foto', [{ name: 'uno.png', mimeType: 'image/png', buffer: upright }])
  await attach(window, 'Foto', [{ name: 'due.png', mimeType: 'image/png', buffer: lying }])
  await expect(window.getByAltText('Foto allegata')).toHaveCount(2)
  await ask(window, 'fanne un PDF con i numeri di pagina')
  await expect(window.locator('.card-head', { hasText: 'Foto in PDF' })).toBeVisible()
  await saveTo(app, target)
  await window.getByRole('button', { name: 'Salva PDF…' }).click()
  await expect(window.getByText('PDF salvato: foto.pdf')).toBeVisible()
  const pages = (await PDFDocument.load(readFileSync(target))).getPages()
  expect(pages.map((page) => page.getWidth() > page.getHeight())).toEqual([false, true])
  // The numbers are text of the page: its fonts are there only when they were asked for.
  expect(pages[0].node.Resources()?.toString()).toContain('/Font')
})

test.describe('a long chat', () => {
  // About three quarters of the smallest context: the next answer crosses the 70%.
  const talk = Array.from({ length: 9 }, (_, index) => [
    {
      role: 'user',
      content: `Capitolo ${index + 1}: parlami della stanza ${index + 1}. ${'Il corridoio è lungo e la luce è bassa. '.repeat(45)}`
    },
    {
      role: 'assistant',
      content: `La stanza ${index + 1} ha ${index + 3} finestre. ${'Le pareti sono chiare e il pavimento è di legno. '.repeat(35)}`
    }
  ]).flat()
  test.use({
    extra: {
      settings: realSettings({ numCtx: 16384 }),
      chats: [
        {
          id: 'casa',
          title: 'La casa grande',
          question: '',
          daysAgo: 0,
          fields: { model: MODEL, messages: talk.map((turn, at) => ({ id: `casa-${at}`, ...turn })), transcript: talk }
        }
      ]
    }
  })

  test('21: it is summarised by itself, and the last exchanges stay word for word', async ({ fioca }) => {
    const { window } = fioca
    await window
      .getByRole('button', { name: /La casa grande/ })
      .first()
      .click()
    await ask(window, 'Quante finestre ha la stanza 9? Rispondi in una riga.')
    /** What the model has in mind now. */
    const transcript = () =>
      window.evaluate(async () => {
        const state = await (globalThis as any).lume.getState()
        const chat = state.conversations.find((item: any) => item.id === 'casa')
        return { turns: chat.transcript ?? [], short: Boolean(chat.contestoCompatto), shown: chat.messages.length }
      })
    await expect.poll(async () => (await transcript()).short, { timeout: 300_000 }).toBe(true)
    await expect(window.getByText('Il modello tiene il riassunto. I messaggi restano in questa chat.')).toBeVisible()
    expect((await transcript()).shown).toBe(20)
    expect((await lastAnswer(window)).content).toMatch(/11|undici/i)
  })
})
