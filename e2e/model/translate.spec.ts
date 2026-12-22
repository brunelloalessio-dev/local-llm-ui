// Ten made-up pages translated by the real model. The program counts the paragraphs and compares numbers, dates and names.
import { copyFileSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { docxText } from '../../src/shared/office/docx'
import { docxFromMarkdown } from '../../src/shared/office/docxWrite'
import { openZip } from '../../src/shared/office/zip'
import { expect, test } from '../app'
import { realSettings } from './real'

test.use({ extra: { settings: realSettings() } })

const PEOPLE = ['Marta Ferraris', 'Giulio Bonetti', 'Teresa Colombo', 'Ahmed Rahimi', 'Paolo Zanella']
const PLACES = ['Verbania', 'Cuneo', 'Bolzano', 'Matera', 'Trieste']
const MONTHS = ['gennaio', 'marzo', 'maggio', 'luglio', 'settembre']

/** A chapter of about a page: each has its people, sums and days. */
const chapter = (n: number): string => {
  const [who, other, place, month] = [PEOPLE[n % 5], PEOPLE[(n + 2) % 5], PLACES[(n * 3) % 5], MONTHS[(n + 1) % 5]]
  const sum = (base: number) => `${base + n}.${String(120 + n * 35)},50`
  return `# Capitolo ${n + 1}: il cantiere di ${place}

Il ${3 + n} ${month} 2026 la cooperativa ha aperto il cantiere di ${place}, affidato alla direzione di ${who}. Il preventivo iniziale era di ${sum(12)} euro, ma già alla fine del primo mese le spese avevano superato la previsione del ${8 + n}%.

La causa principale è stata la pioggia: per ${11 + n} giorni gli operai non hanno potuto lavorare sul tetto, e i materiali lasciati all’aperto si sono rovinati. ${who} ha chiesto subito una proroga, che il Comune ha concesso fino al ${20 + n}/09/2026.

## Cosa è stato fatto

- Sostituite ${140 + n * 7} tegole sul lato nord
- Rifatto l’impianto elettrico dei piani 1 e 2
- Portati in discarica ${3 + n},5 metri cubi di macerie

Durante i lavori è emerso un problema che nessuno aveva previsto: sotto il pavimento della cucina passava una vecchia tubatura di piombo, non segnata in nessuna pianta. ${other}, che segue la sicurezza, ha fermato tutto per ${2 + n} giorni e ha fatto venire una ditta specializzata.

| Voce | Previsto | Speso |
| --- | --- | --- |
| Tetto | ${sum(4)} | ${sum(5)} |
| Impianto elettrico | ${sum(2)} | ${sum(2)} |
| Smaltimento | 850,00 | ${1100 + n},00 |

Non è stata una decisione facile, perché ogni giorno di fermo costa circa ${430 + n * 10} euro. Col senno di poi, però, si è rivelata giusta: se la tubatura si fosse rotta a lavori finiti, si sarebbe dovuto rifare il pavimento da capo.

## Cosa resta da fare

Entro il ${10 + n} dicembre 2026 vanno consegnate le chiavi alle famiglie. Prima di quella data ${who} deve ancora:

1. far collaudare la caldaia, matricola CL-${4410 + n}
2. pagare l’ultima rata di ${sum(3)} euro
3. raccogliere le firme dei condomini

Chi volesse vedere il cantiere può scrivere a ${place.toLowerCase()}@cooperativa.example oppure presentarsi il sabato mattina, dalle 9:30 alle 12:00, con scarpe adatte.`
}

test('ten pages keep every paragraph, number, date and name', async ({ fioca }) => {
  const { app, window } = fioca
  const folder = mkdtempSync(join(tmpdir(), 'fioca-model-'))
  const [original, made] = [join(folder, 'relazione.docx'), join(folder, 'report.docx')]
  writeFileSync(original, docxFromMarkdown(Array.from({ length: 10 }, (_, n) => chapter(n)).join('\n\n')))
  await expect(window.locator('#messaggio')).toBeEnabled()
  await app.evaluate(
    ({ dialog }, [from, to]) => {
      dialog.showOpenDialog = (async () => ({ canceled: false, filePaths: [from] })) as typeof dialog.showOpenDialog
      dialog.showSaveDialog = (async () => ({ canceled: false, filePath: to })) as typeof dialog.showSaveDialog
    },
    [original, made]
  )
  await window.getByRole('button', { name: 'Allega' }).click()
  await window.getByRole('menuitem', { name: 'Traduci un documento…' }).click()
  const sheet = window.getByRole('dialog', { name: 'Traduci un documento' })
  await sheet.getByRole('button', { name: 'Scegli il file…' }).click()
  const from = Date.now()
  await sheet.getByRole('button', { name: 'Traduci', exact: true }).click()
  await expect(sheet.getByRole('button', { name: 'Salva Word…' })).toBeVisible({ timeout: 800_000 })
  const state = await window.evaluate(() => (globalThis as any).lume.translate.state())
  console.log(
    `» ${state.total} paragrafi in ${Math.round((Date.now() - from) / 1000)} s, da controllare ${state.doubtful}`
  )
  for (const { source, translated, why } of state.doubts) console.log(`  [${why}] ${source}\n    → ${translated}`)
  await sheet.getByRole('button', { name: 'Salva Word…' }).click()
  await expect(sheet.getByText('Salvato.')).toBeVisible()
  const lines = async (path: string) => docxText(await openZip(readFileSync(path))('word/document.xml')).split('\n')
  const [before, after] = [await lines(original), await lines(made)]
  console.log(after.slice(0, 14).join('\n'))
  if (process.env.KEEP) copyFileSync(made, process.env.KEEP)
  expect(after).toHaveLength(before.length)
  expect(state.doubts.filter(({ why }: { why: string }) => why === 'missing')).toHaveLength(0)
  // One in twenty may be a way of writing it, such as «9:30 am»: they are told, and looked at by the person.
  expect(state.doubtful).toBeLessThanOrEqual(Math.ceil(state.total / 20))
  expect(after.join('\n')).not.toMatch(/\b(?:cantiere|pioggia|macerie)\b/i)
})
