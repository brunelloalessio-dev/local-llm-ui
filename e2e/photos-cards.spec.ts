// The photo tour of the cards and screens that came from 2.32 to 3.0: bills, warranty, reply to a voice note, letter, menu, quotes, statement, deadlines, PDF and signature, collection, sheet, marks
// on a photo, guide, mail, recipe, contact, translator, presentation, two chats side by side.
// On demand, like photos.spec.ts: `E2E_FOTO=1 npx playwright test photos-cards`, `FOTO_LANG=en` for English,
// `FOTO_ONLY=phone` or `window` for half of it, `FOTO_SCENES=lettera,menu` for some.
// It checks nothing: the pictures are for looking at.
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { PDFDocument } from '@cantoo/pdf-lib'
import { devices, webkit, type Page } from '@playwright/test'
import { APPEARANCE_KEY } from '../src/shared/appearance'
import { readBill } from '../src/shared/bills'
import { compareBills } from '../src/shared/billsCompare'
import { recurringIn } from '../src/shared/recurring'
import { BILLS, billText } from '../test/billFiles'
import { QUOTES_BLOCK } from '../test/quoteFiles'
import { SIGNED } from '../test/statements'
import { expect, openCopy, skipNews, test } from './app'

type Copy = Pick<Awaited<ReturnType<typeof openCopy>>, 'app' | 'window' | 'ollama'>

const FOLDER = resolve(__dirname, '..', process.env.E2E_FOTO_DIR ?? 'foto-e2e')
const LANGUAGE = process.env.FOTO_LANG === 'en' ? 'en' : 'it'
const ENGLISH = LANGUAGE === 'en'
/** A word of the interface in the language of the tour. */
const say = (italian: string, english: string) => (ENGLISH ? english : italian)

const PAPER = join(mkdtempSync(join(tmpdir(), 'fioca-tour-')), 'contratto-di-affitto-appartamento.pdf')

/** Two people, one file: the user's question and the answer with a card. */
const chat = (id: string, title: string, question: string, content: string, answer: Record<string, unknown> = {}) => ({
  id,
  title,
  question,
  daysAgo: 0,
  answer: { content, ...answer }
})
/** A block Fioca draws. */
const block = (kind: string, data: unknown) => `Ecco.\n\n\`\`\`${kind}\n${JSON.stringify(data)}\n\`\`\``

const RECIPE = {
  titolo: 'Risotto alla zucca con rosmarino e nocciole tostate',
  persone: 4,
  ingredienti: ['320 g di riso Carnaroli', '600 g di zucca', '1/2 cipolla', '1,2 l di brodo vegetale', 'Sale q.b.'],
  passi: [
    'Rosola la zucca a cubetti con la cipolla 10 minuti, finché si ammorbidisce',
    'Tosta il riso, sfuma e cuoci 18 minuti aggiungendo il brodo poco alla volta',
    'Manteca e lascia riposare 2 minuti'
  ]
}
const DECK = {
  titolo: 'Il faro di Punta Alta',
  diapositive: [
    { titolo: 'Il faro di Punta Alta', punti: ['Perché vale la visita'] },
    { titolo: 'La storia', punti: ['Costruito nel 1874', 'Automatico dal 1968', 'Ancora acceso ogni notte'] },
    {
      titolo: 'Un titolo molto lungo che deve andare a capo senza uscire dal riquadro',
      punti: ['41 metri', '214 gradini']
    },
    { titolo: 'La visita', punti: ['Il sabato', '7 euro'] }
  ]
}
const LETTER = {
  mittente: 'Mario Rossi',
  destinatario: 'Palestra Corpo Libero e Benessere S.r.l.',
  oggetto: 'Disdetta dell’abbonamento annuale',
  testo:
    'Gentili Signori,\n\ncomunico la disdetta dell’abbonamento n. 778899 alla sua scadenza naturale.\n\nVi chiedo una conferma scritta.',
  chiusura: 'Cordiali saluti'
}
const MENU = {
  persone: 3,
  giorni: ['lunedì', 'martedì', 'mercoledì', 'giovedì', 'venerdì', 'sabato', 'domenica'].map((giorno, index) => ({
    giorno,
    piatti: [
      {
        piatto: ['Pasta e ceci', 'Riso al pomodoro e basilico'][index % 2],
        ingredienti: ['240 g di pasta', '300 g di ceci']
      },
      {
        piatto: ['Frittata di zucchine', 'Pollo al limone con patate'][index % 2],
        ingredienti: ['6 uova', '2 zucchine']
      }
    ]
  }))
}
/** A day some weeks from now, as a contract writes it. */
const later = (days: number) => new Date(Date.now() + days * 86_400_000).toLocaleDateString('it-IT', { day: '2-digit', month: '2-digit', year: 'numeric' }) // prettier-ignore
const TABLE =
  'Le bollette:\n\n| Voce | Mese | Importo |\n| --- | --- | --- |\n| Luce | Ottobre | 64,20 € |\n| Gas | Ottobre | 38,00 € |\n| Internet | Novembre | 29,90 € |\n\n```grafico\n{"tipo":"barre","titolo":"Bollette","dati":[{"nome":"Luce","valore":64.2},{"nome":"Gas","valore":38},{"nome":"Internet","valore":29.9}]}\n```'

test.skip(!process.env.E2E_FOTO, 'only with E2E_FOTO=1')
test.use({
  extra: {
    language: LANGUAGE,
    chats: [
      chat('ricetta', 'Ricetta', 'Un risotto per 4?', block('ricetta', RECIPE)),
      chat(
        'mail',
        'Mail',
        'Rispondi ad Anna',
        block('mail', {
          a: 'anna@esempio.it',
          oggetto: 'Re: Preventivo tende per il soggiorno',
          testo: 'Gentile Anna,\n\nla misura va bene. Possiamo vederci giovedì?\n\nGrazie'
        })
      ),
      chat(
        'contatto',
        'Contatto',
        'Salvami questo contatto',
        block('contatto', {
          nome: 'Anna Verdi',
          azienda: 'Tende Verdi Srl',
          telefono: '333 12',
          email: 'anna@tende',
          indirizzo: 'Via Roma 12, 20121 Milano'
        })
      ),
      chat('diapositive', 'Diapositive', 'Fammi 4 diapositive', block('diapositive', DECK)),
      chat('tabella', 'Tabella', 'Le bollette?', TABLE),
      chat('lettera', 'Lettera', 'Scrivi la disdetta della palestra', block('lettera', LETTER)),
      chat('menu', 'Menu', 'Il menu della settimana per 3', block('menu', MENU)),
      chat('preventivi', 'Preventivi', 'Confronta i preventivi', block('preventivi', QUOTES_BLOCK)),
      chat('bollette', 'Bollette', 'Confronta le bollette', 'È salito il prezzo, non quanto consumi.', {
        bills: compareBills(BILLS.flatMap(({ name, pages }) => readBill({ name, text: billText(pages) })))
      }),
      chat('garanzia', 'Garanzia', 'Ho comprato la lavatrice', 'Controlla la scheda qui sotto.', {
        warranty: { what: 'lavatrice', day: '', cents: 49900, months: 24, text: '', state: 'proposed' }
      }),
      chat(
        'vocale',
        'Vocale',
        'Rispondi a questo vocale.',
        'Ciao Marta, va bene giovedì alle 9. Porto io il contratto!',
        {
          voiceReply: true
        }
      ),
      chat('estratto', 'Estratto', 'Che abbonamenti ho?', 'La polizza e il cinema sono aumentati.', {
        recurring: recurringIn([{ name: 'movimenti.xlsx', text: SIGNED, cut: false }])
      })
    ],
    projectDocuments: [
      {
        name: 'contratto-palestra-corpo-libero.pdf',
        text: `[pagina 1]\nScadenza ${later(70)}.\n\n[pagina 3]\nDisdetta con preavviso di 60 giorni.`
      },
      { name: 'polizza_auto.pdf', text: `[pagina 1]\nLa polizza scade il ${later(200)}.` }
    ]
  }
})

type Scene = { name: string; open: (page: Page, phone: boolean) => Promise<void> }

/** Opens a chat of the list, from the drawer on the phone. */
async function openChat(page: Page, title: string, phone: boolean): Promise<void> {
  if (phone) await page.getByRole('button', { name: say('Conversazioni', 'Chats'), exact: true }).tap()
  await page.getByRole('button', { name: title, exact: true }).first().click()
}
/** A scene that is a chat and nothing more. */
const card = (name: string, title: string): Scene => ({
  name,
  open: async (page, phone) => {
    await openChat(page, title, phone)
    await page.waitForTimeout(500)
  }
})

const SCENES: Scene[] = [
  card('lettera', 'Lettera'),
  {
    name: 'menu',
    open: async (page, phone) => {
      await openChat(page, 'Menu', phone)
      await page.getByRole('button', { name: /^(martedì|Tuesday)/ }).click()
    }
  },
  card('preventivi', 'Preventivi'),
  card('estratto', 'Estratto'),
  card('bollette', 'Bollette'),
  card('garanzia', 'Garanzia'),
  card('vocale', 'Vocale'),
  {
    name: 'scadenze',
    open: async (page, phone) => {
      if (phone) await page.getByRole('button', { name: say('Conversazioni', 'Chats'), exact: true }).tap()
      await page.getByRole('button', { name: say('Questa settimana', 'This week') }).click()
      const remind = page.getByRole('button', { name: say('Ricordamelo prima', 'Remind me before') }).first()
      if (!phone) await remind.click()
    }
  },
  card('ricetta', 'Ricetta'),
  card('mail', 'Mail'),
  card('contatto', 'Contatto'),
  {
    name: 'diapositive',
    open: async (page, phone) => {
      await openChat(page, 'Diapositive', phone)
      await page.getByRole('button', { name: /^(Diapositiva|Slide) 3/ }).click()
    }
  },
  card('tabella', 'Tabella'),
  {
    name: 'foglio',
    open: async (page, phone) => {
      await openChat(page, 'Tabella', phone)
      await page
        .locator('.table-frame')
        .last()
        .getByRole('button', { name: say('Foglio', 'Sheet') })
        .click()
      await page.getByRole('gridcell', { name: 'Internet' }).click()
    }
  },
  {
    name: 'raccolta',
    open: async (page, phone) => {
      await openChat(page, 'Tabella', phone)
      const keep = page
        .locator('.table-frame')
        .last()
        .getByRole('button', { name: say('Tieni', 'Keep'), exact: true })
      if (await keep.count()) await keep.click()
      if (phone) await page.getByRole('button', { name: say('Conversazioni', 'Chats'), exact: true }).tap()
      await page
        .getByRole('button', { name: say('Raccolta', 'Collection'), exact: true })
        .first()
        .click()
    }
  },
  {
    name: 'segni',
    open: async (page) => {
      const png = await page.evaluate(() => {
        const canvas = Object.assign(document.createElement('canvas'), { width: 900, height: 600 })
        const pen = canvas.getContext('2d')!
        pen.fillStyle = '#d9d2c0'
        pen.fillRect(0, 0, 900, 600)
        pen.fillStyle = '#365'
        pen.fillRect(520, 200, 180, 260)
        return canvas.toDataURL('image/png').split(',')[1]
      })
      await page.getByRole('button', { name: say('Allega', 'Attach'), exact: true }).click()
      const chooser = page.waitForEvent('filechooser')
      await page.getByRole('menuitem', { name: say('Foto', 'Photo'), exact: true }).click()
      await (await chooser).setFiles({ name: 'foto.png', mimeType: 'image/png', buffer: Buffer.from(png, 'base64') })
      await page.getByRole('button', { name: say('Segna sulla foto', 'Mark the photo') }).click()
      const area = (await page.getByRole('img', { name: /La foto|The photo/ }).boundingBox())!
      await page.mouse.move(area.x + area.width * 0.55, area.y + area.height * 0.3)
      await page.mouse.down()
      await page.mouse.move(area.x + area.width * 0.82, area.y + area.height * 0.8, { steps: 4 })
      await page.mouse.up()
    }
  },
  {
    name: 'traduttore',
    open: async (page) => {
      await page.getByRole('button', { name: say('Altre azioni', 'More actions') }).click()
      await page.getByRole('menuitem', { name: say('Traduttore a due', 'Translator for two') }).click()
    }
  }
]

/** Photographs every scene in both themes at one width. */
async function tour(page: Page, scenes: Scene[], width: number, phone: boolean): Promise<void> {
  const wanted = process.env.FOTO_SCENES?.split(',')
  for (const scene of scenes.filter(({ name }) => !wanted || wanted.includes(name)))
    for (const theme of ['dark', 'light']) {
      await page.evaluate(
        ([key, value]) => localStorage.setItem(key, JSON.stringify({ theme: value })),
        [APPEARANCE_KEY, theme]
      )
      await page.emulateMedia({ reducedMotion: 'reduce' })
      await page.reload()
      await expect(page.locator('#messaggio')).toBeVisible()
      const path = `${FOLDER}/${scene.name}-${width}-${theme}-${LANGUAGE}.png`
      await scene.open(page, phone).catch((error) => console.log('SALTATA', path, String(error).split('\n')[0]))
      await page.waitForTimeout(400)
      await page.screenshot({ path })
    }
}

/** The window at two widths, then what is only there: a PDF to sign, and a chat to the side. */
async function photographWindow({ app, window, ollama }: Copy): Promise<void> {
  for (const width of [1100, 760]) {
    await app.evaluate(({ BrowserWindow }, w) => BrowserWindow.getAllWindows()[0]?.setSize(w, 800), width)
    await tour(window, SCENES, width, false)
  }

  if (process.env.FOTO_SCENES) return

  // Only in the window: a PDF to sign, and a chat to the side.
  await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0]?.setSize(1100, 800))
  const pdf = await PDFDocument.create()
  for (const title of ['Contratto di affitto', 'Condizioni', 'Firme'])
    pdf.addPage([595, 842]).drawText(title, { x: 60, y: 740, size: 24 })
  writeFileSync(PAPER, await pdf.save())
  // The translator of the last scene is still open.
  await window.reload()
  ollama.replies.push({ tool: 'lavora_pdf', args: { operazione: 'firma' } }, 'Metti la firma sulla pagina.')
  await window.getByRole('button', { name: say('Allega', 'Attach'), exact: true }).click()
  const chooser = window.waitForEvent('filechooser')
  await window.getByRole('menuitem', { name: say('Documento', 'Document'), exact: true }).click()
  await (await chooser).setFiles(PAPER)
  await expect(window.getByText('contratto-di-affitto-appartamento.pdf')).toBeVisible()
  await window.locator('#messaggio').fill('Voglio firmarlo')
  await window.getByRole('button', { name: say('Invia', 'Send'), exact: true }).click()
  const sign = window.getByRole('button', { name: say('Metti la firma', 'Add the signature') })
  await expect(sign).toBeVisible()
  const signed: Scene[] = [
    { name: 'pdf', open: async () => window.waitForTimeout(600) },
    {
      name: 'firma-disegno',
      open: async () => {
        await sign.click()
        const pad = (await window.getByRole('img', { name: say('Disegna qui la firma', 'Draw') }).boundingBox())!
        await window.mouse.move(pad.x + 100, pad.y + 120)
        await window.mouse.down()
        for (const [x, y] of [[140, 60], [180, 150], [230, 70], [320, 130]]) await window.mouse.move(pad.x + x, pad.y + y, { steps: 5 }) // prettier-ignore
        await window.mouse.up()
      }
    },
    {
      name: 'firma-pagina',
      open: async () => {
        await signed[1].open(window, false)
        await window.getByRole('button', { name: say('Usa questa firma', 'Use this signature') }).click()
        await window.waitForTimeout(500)
      }
    },
    {
      name: 'a-lato',
      open: async () => {
        const row = window.getByRole('listitem').filter({ hasText: 'Ricetta' }).first()
        await row.hover()
        await row.getByRole('button', { name: say('Azioni conversazione', 'Chat actions') }).click()
        await window.getByRole('menuitem', { name: say('Apri a lato', 'Open to the side') }).click()
      }
    }
  ]
  await tour(window, signed, 1100, false)
}

/** The page of the phone. */
async function photographPhone(address: string): Promise<void> {
  const browser = await webkit.launch()
  try {
    const phone = await browser.newPage({
      ...devices['iPhone 15'],
      viewport: { width: 390, height: 844 },
      serviceWorkers: 'block'
    })
    await skipNews(phone)
    await phone.goto(address)
    phone.setDefaultTimeout(15_000)
    await tour(phone, SCENES, 390, true)
  } finally {
    await browser.close()
  }
}

test('photographs the new cards at three widths', async ({ fioca }) => {
  test.setTimeout(900_000)
  mkdirSync(FOLDER, { recursive: true })
  if (process.env.FOTO_ONLY !== 'phone') await photographWindow(fioca)
  if (process.env.FOTO_ONLY !== 'window') await photographPhone(fioca.address)
})
