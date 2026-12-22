// Exact answers and the memory of the model, seen on the screen: the program does the sums and the checks, the model
// asks for them. The numbers are those of the manual trials they replace (`piano/prove.md`).
import { execFileSync } from 'node:child_process'
import { expect, test } from '../app'
import { ask, attach, MODEL, newChat, realSettings } from './real'

test.use({ extra: { settings: realSettings() } })

/** @returns what Ollama says is in memory, one line each model */
const loaded = () => execFileSync('ollama', ['ps'], { encoding: 'utf8' })

/** Sixty made-up movements: twenty are fuel. A short sheet the model adds up by itself, and then nothing is tried. */
const MOVEMENTS = Array.from({ length: 60 }, (_, row) => ({
  date: `2026-${String(1 + Math.floor(row / 5)).padStart(2, '0')}-${String(3 + (row % 5) * 5).padStart(2, '0')}`,
  what: ['Gasolio', 'Spesa', 'Cinema'][row % 3],
  cents: 4137 + row * 173
}))
const euros = (cents: number) => (cents / 100).toFixed(2).replace('.', ',')
const FUEL = euros(MOVEMENTS.reduce((all, { what, cents }) => all + (what === 'Gasolio' ? cents : 0), 0))

test('56: a sum on a sheet is done by the program, and the line says so', async ({ fioca }) => {
  const { window } = fioca
  const sheet = ['Data;Voce;Importo', ...MOVEMENTS.map((row) => `${row.date};${row.what};${euros(row.cents)}`)].join(
    '\n'
  )
  await newChat(window)
  await attach(window, 'Documento', [{ name: 'spese.csv', mimeType: 'text/csv', buffer: Buffer.from(sheet) }])
  await expect(window.getByText('spese.csv')).toBeVisible()
  const answer = await ask(window, 'Quanto ho speso di gasolio?')
  expect(answer.content.replace(/\./g, '')).toContain(FUEL)
  expect(answer.traces?.some((trace) => trace.name === 'somma_colonne')).toBe(true)
  await expect(window.getByText(/Ho fatto i conti/).first()).toBeVisible()
})

test('60: a right IBAN and a wrong one are told apart, with the line of the check', async ({ fioca }) => {
  const { window } = fioca
  await newChat(window)
  const right = await ask(window, 'Controlla questo IBAN: IT60X0542811101000000123456')
  expect(right.traces?.some((trace) => trace.name === 'controlla_formato')).toBe(true)
  await expect(window.getByText('Controllo del formato').first()).toBeAttached()
  const wrong = await ask(window, 'E questo? IT60X0542811101000000123457')
  expect(wrong.content).toMatch(/non (è |risulta |sembra )?(valid|corrett|torna)|errat|sbagliat/i)
})

test('17, 38, 74: writing loads the model once, the answer says its speed, and the memory is freed', async ({
  fioca
}) => {
  const { window } = fioca
  execFileSync('ollama', ['stop', MODEL])
  await expect.poll(loaded, { timeout: 60_000 }).not.toContain(MODEL)
  await newChat(window)
  await window.locator('#messaggio').fill('Quanto fa 1240 per 17,5?')
  await expect.poll(loaded, { timeout: 180_000 }).toContain(MODEL)
  const before = loaded().split('\n').find((line) => line.includes(MODEL)) // prettier-ignore
  await ask(window, 'Quanto fa 1240 per 17,5?')
  const after = loaded().split('\n').find((line) => line.includes(MODEL)) // prettier-ignore
  // The same context: a different one would have loaded the model again.
  const context = (line = '') => line.match(/(?:GPU|CPU)\s+(\d+)/)?.[1]
  expect(context(after)).toBe(context(before))
  // The speed is inside the steps, which are folded.
  await window.locator('details summary').filter({ visible: true }).last().click()
  await expect(window.getByText(/parol[ae] al secondo/).first()).toBeAttached()
  await window.getByRole('button', { name: 'Libera la memoria' }).first().click()
  await expect.poll(loaded, { timeout: 60_000 }).not.toContain(MODEL)
})
