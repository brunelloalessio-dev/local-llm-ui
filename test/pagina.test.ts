// Checks how the phone refreshes its saved copy of the page (`shared/pagina.ts`).
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { rinfrescaCopia, type Chiedi } from '../src/shared/pagina'

/** A tiny page, told apart by the name of its script. */
const pagina = (nome: string) => `<script src="/assets/${nome}.js"></script>`

/**
 * A fake `fetch` that notes what is asked.
 *
 * @param risposte Answer to give for each address.
 * @returns The fake function and the list of requests received.
 */
function finto(risposte: (url: string) => Response) {
  const chieste: { url: string; cache?: string }[] = []
  // Notes address and cache mode, then answers.
  const chiedi: Chiedi = async (url, opzioni) => {
    chieste.push({ url, cache: opzioni.cache })
    return risposte(url)
  }
  return { chiedi, chieste }
}

test('la copia che apre l’icona si rinfresca dal computer', async () => {
  const { chiedi, chieste } = finto(() => new Response(pagina('nuovo')))
  assert.equal(await rinfrescaCopia(chiedi), true)
  assert.deepEqual(chieste.at(-1), { url: '/', cache: 'reload' })
})

test('in Safari la copia non si chiede mai con fetch: l’icona poi non la aprirebbe', async () => {
  const { chiedi, chieste } = finto(() => new Response(pagina('nuovo')))
  assert.equal(await rinfrescaCopia(chiedi, async () => pagina('nuovo')), true)
  assert.equal(chieste.some((richiesta) => richiesta.url === '/'), false)
  assert.equal(await rinfrescaCopia(chiedi, async () => pagina('vecchio')), false)
  assert.equal(await rinfrescaCopia(chiedi, () => Promise.reject(new Error('non arriva'))), false)
})

test('a computer spento non si tocca la copia', async () => {
  const { chiedi, chieste } = finto(() => {
    throw new TypeError('Failed to fetch')
  })
  assert.equal(await rinfrescaCopia(chiedi), false)
  assert.equal(chieste.some((richiesta) => richiesta.url === '/'), false)
})

test('un errore o una pagina che non è di Lume non contano come risposta', async () => {
  for (const risposta of [() => new Response('no', { status: 500 }), () => new Response('<h1>Router</h1>')]) {
    const { chiedi, chieste } = finto(risposta)
    assert.equal(await rinfrescaCopia(chiedi), false)
    assert.equal(chieste.length, 1)
  }
})

test('una copia vecchia data al posto di quella nuova non fa ricaricare', async () => {
  const { chiedi } = finto((url) => new Response(pagina(url === '/' ? 'vecchio' : 'nuovo')))
  assert.equal(await rinfrescaCopia(chiedi), false)
})
