import assert from 'node:assert/strict'
import { test } from 'node:test'
import { rinfrescaCopia, type Chiedi } from '../src/shared/pagina'

const pagina = (nome: string) => `<script src="/assets/${nome}.js"></script>`

function finto(risposte: (url: string) => Response) {
  const chieste: { url: string; cache?: string }[] = []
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
