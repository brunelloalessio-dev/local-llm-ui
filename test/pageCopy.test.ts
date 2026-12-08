// Checks how the phone refreshes its saved copy of the page (`shared/pageCopy.ts`).
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { refreshCopy, type Fetcher } from '../src/shared/pageCopy'

/** A tiny page, told apart by the name of its script. */
const page = (name: string) => `<script src="/assets/${name}.js"></script>`

/**
 * A fake `fetch` that notes what is asked.
 *
 * @param respond Answer to give for each address.
 * @returns The fake function and the list of requests received.
 */
function fakeFetch(respond: (url: string) => Response) {
  const asked: { url: string; cache?: string }[] = []
  // Notes address and cache mode, then answers.
  const fetcher: Fetcher = async (url, options) => {
    asked.push({ url, cache: options.cache })
    return respond(url)
  }
  return { fetcher, asked }
}

test('the copy the icon opens is refreshed from the computer', async () => {
  const { fetcher, asked } = fakeFetch(() => new Response(page('nuovo')))
  assert.equal(await refreshCopy(fetcher), true)
  assert.deepEqual(asked.at(-1), { url: '/', cache: 'reload' })
})

test('in Safari the copy is never asked with fetch: the icon would then not open it', async () => {
  const { fetcher, asked } = fakeFetch(() => new Response(page('nuovo')))
  assert.equal(await refreshCopy(fetcher, async () => page('nuovo')), true)
  assert.equal(
    asked.some((request) => request.url === '/'),
    false
  )
  assert.equal(await refreshCopy(fetcher, async () => page('vecchio')), false)
  assert.equal(await refreshCopy(fetcher, () => Promise.reject(new Error('non arriva'))), false)
})

test('with the computer off the copy is not touched', async () => {
  const { fetcher, asked } = fakeFetch(() => {
    throw new TypeError('Failed to fetch')
  })
  assert.equal(await refreshCopy(fetcher), false)
  assert.equal(
    asked.some((request) => request.url === '/'),
    false
  )
})

test('an error or a page that is not Lume’s do not count as an answer', async () => {
  for (const respond of [() => new Response('no', { status: 500 }), () => new Response('<h1>Router</h1>')]) {
    const { fetcher, asked } = fakeFetch(respond)
    assert.equal(await refreshCopy(fetcher), false)
    assert.equal(asked.length, 1)
  }
})

test('an old copy given in place of the new one does not cause a reload', async () => {
  const { fetcher } = fakeFetch((url) => new Response(page(url === '/' ? 'vecchio' : 'nuovo')))
  assert.equal(await refreshCopy(fetcher), false)
})
