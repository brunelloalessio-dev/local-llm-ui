// LM Studio and Jan for real: found by themselves, used for a chat with a tool, and reached with extra headers.
// ! By hand only: the programs must be open with their server on and a model loaded (`SERVER=LM Studio` or `Jan`).
import { createServer, request, type IncomingHttpHeaders } from 'node:http'
import type { AddressInfo } from 'node:net'
import { expect, test } from '../app'
import { ask, newChat } from './real'

const NAME = process.env.SERVER ?? ''
const PORT = NAME === 'Jan' ? 1337 : 1234

test.skip(!NAME, 'only with SERVER="LM Studio" or SERVER=Jan')

/** Opens Settings › Model. */
async function openModel(window: import('@playwright/test').Page) {
  await window.getByRole('button', { name: 'Impostazioni' }).click()
  const sheet = window.locator('form.sheet-panel')
  await sheet.getByRole('navigation').getByRole('button', { name: 'Modello', exact: true }).click()
  return sheet
}

test('71: the server is found, answers, and uses the calculator', async ({ fioca }) => {
  const { window } = fioca
  const sheet = await openModel(window)
  // The programs found are offered once the format is chosen.
  await sheet.getByRole('button', { name: 'Server del modello: Ollama' }).click()
  await window.getByRole('menuitemradio', { name: 'Formato OpenAI' }).click()
  await sheet.getByRole('button', { name: new RegExp(`^Usa ${NAME}`) }).click()
  await sheet.getByRole('button', { name: 'Salva', exact: true }).click()
  await expect(sheet).toBeHidden()
  await window.reload()
  await newChat(window)
  await expect(window.getByText(/Resta su questo computer/).first()).toBeVisible()
  // Jan starts its models with 8,192 of context: with Web on the instructions alone nearly fill it.
  await window.getByRole('button', { name: 'Ricerca web' }).click()
  const hello = await ask(window, 'Rispondi solo con la parola: lanterna')
  expect(hello.content).toMatch(/lanterna/i)
  const sum = await ask(window, 'Quanto fa il 17,5% di 2.340 euro? Usa la calcolatrice.')
  expect(sum.traces?.some((trace) => trace.name === 'calcola')).toBe(true)
  expect(sum.content).toMatch(/409[,.]5/)
})

test('71: the extra headers reach a proxy in front of the server', async ({ fioca }) => {
  const { window } = fioca
  const seen: IncomingHttpHeaders[] = []
  const proxy = createServer((req, res) => {
    seen.push(req.headers)
    const onward = request(
      {
        host: '127.0.0.1',
        port: PORT,
        path: req.url,
        method: req.method,
        headers: { ...req.headers, host: `127.0.0.1:${PORT}` }
      },
      (answer) => {
        res.writeHead(answer.statusCode ?? 502, answer.headers)
        answer.pipe(res)
      }
    )
    onward.on('error', () => res.destroy())
    req.pipe(onward)
  })
  await new Promise<void>((ready) => proxy.listen(0, '127.0.0.1', ready))
  try {
    const url = `http://127.0.0.1:${(proxy.address() as AddressInfo).port}/v1`
    const { data } = await (await fetch(`http://127.0.0.1:${PORT}/v1/models`)).json()
    const model = data.map((item: { id: string }) => item.id).find((id: string) => /qwen3/i.test(id)) ?? data[0].id
    await window.evaluate(
      ([openaiBaseUrl, defaultModel]) =>
        (globalThis as any).lume.saveSettings({
          provider: 'openai',
          openaiBaseUrl,
          defaultModel,
          extraHeaders: 'X-Fioca-Prova: lanterna'
        }),
      [url, model]
    )
    await window.reload()
    await newChat(window)
    await ask(window, 'Rispondi solo con la parola: faro')
    expect(seen.length).toBeGreaterThan(0)
    expect(seen.every((headers) => headers['x-fioca-prova'] === 'lanterna')).toBe(true)
  } finally {
    proxy.close()
  }
})
