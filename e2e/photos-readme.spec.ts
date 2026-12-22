// The two pictures of the README, always the same way: `README_FOTO=<folder> npx playwright test photos-readme`.
// Made-up chats and a fake model with the name of a real one. On a Mac with a Retina screen they come out twice as
// large: `sips -z 1041 1499 fioca-computer.png` and `sips -z 1098 507 fioca-telefono.png` bring them to size.
import { devices, webkit } from '@playwright/test'
import { APPEARANCE_KEY } from '../src/shared/appearance'
import { expect, skipNews, test } from './app'

const MODEL = 'gemma4:26b-a4b-it-qat'
const turn = (id: string, question: string, content: string) => [
  { id: `${id}-q`, role: 'user', content: question },
  { id: `${id}-a`, role: 'assistant', content }
]
const LIGHTHOUSE = [
  ...turn(
    'one',
    'Raccontami in breve come funziona un faro.',
    'Un faro ha una lampada al centro di una lente che ne raccoglie la luce in un fascio.\n\n- La lente di Fresnel concentra la luce.\n- La rotazione dà il ritmo di lampeggi.\n- Ogni faro ha il suo ritmo, così le navi lo riconoscono.'
  ),
  ...turn(
    'two',
    'E di giorno?',
    'Di giorno si riconosce dalla forma e dai colori della torre, che le carte nautiche descrivono.'
  )
]

test.skip(!process.env.README_FOTO, 'only with README_FOTO=<folder>')
test.use({
  extra: {
    settings: {
      defaultModel: MODEL,
      model: MODEL,
      quaderni: [
        { id: 'personale', nome: 'Personale', nota: '' },
        { id: 'casa', nome: 'Casa', nota: '' }
      ]
    },
    chats: [
      {
        id: 'luce',
        title: 'Come funziona un faro',
        question: '',
        daysAgo: 0,
        fields: { model: MODEL, messages: LIGHTHOUSE, transcript: LIGHTHOUSE }
      },
      { id: 'codice', title: 'Un pezzo di codice', question: 'Lo spieghi?', daysAgo: 0, fields: { model: MODEL } }
    ]
  }
})

test('photographs the window and the phone for the README', async ({ fioca }) => {
  const folder = process.env.README_FOTO!
  const { app, window, ollama, address } = fioca
  // The fake server lists the model once it has «downloaded» it.
  await (await fetch(`${ollama.url}/api/pull`, { method: 'POST', body: JSON.stringify({ model: MODEL }) })).text()
  await window.evaluate(async () => {
    const { lume } = globalThis as any
    await lume.deleteConversation('faro')
    await lume.svuotaCestino()
  })
  await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0]?.setSize(1180, 820))
  await window.reload()
  await window.getByRole('button', { name: 'Come funziona un faro', exact: true }).first().click()

  const browser = await webkit.launch()
  try {
    const phone = await browser.newPage({ ...devices['iPhone 15'], viewport: { width: 390, height: 844 }, serviceWorkers: 'block' }) // prettier-ignore
    await skipNews(phone)
    // As from the icon on the Home screen: without the line about the buttons of Safari.
    await phone.addInitScript(() => Object.defineProperty(navigator, 'standalone', { get: () => true }))
    await phone.goto(address)
    await phone.evaluate(([key]) => localStorage.setItem(key, JSON.stringify({ theme: 'light' })), [APPEARANCE_KEY])
    await phone.reload()
    await expect(phone.getByText('Di giorno si riconosce')).toBeVisible()
    // The candle of an opening from the Home screen goes away.
    await phone.waitForTimeout(4000)
    await phone.screenshot({ path: `${folder}/fioca-telefono.png` })
  } finally {
    await browser.close()
  }

  await window.getByRole('button', { name: 'Nuova chat', exact: true }).first().click()
  await window.waitForTimeout(4000)
  await window.screenshot({ path: `${folder}/fioca-computer.png` })
})
