// Checks that the links to files and pictures written in the public Markdown pages point at something that exists.
import assert from 'node:assert/strict'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { test } from 'node:test'

const root = resolve(import.meta.dirname, '..')

/** The installation pictures still to be taken (postponed): the list can only shrink. */
const PICTURES_TO_COME = 'immagini/installazione/'

/**
 * The Markdown pages people read: the files in the root and everything under `docs/`.
 *
 * @returns their paths, relative to the root
 */
function pages(): string[] {
  const found = readdirSync(root).filter((name) => name.endsWith('.md'))
  /** Every Markdown file under a folder, at any depth. */
  const walk = (folder: string): string[] =>
    readdirSync(join(root, folder), { withFileTypes: true }).flatMap((entry) =>
      entry.isDirectory()
        ? walk(join(folder, entry.name))
        : entry.name.endsWith('.md')
          ? [join(folder, entry.name)]
          : []
    )
  return [...found, ...walk('docs')]
}

test('relative links in the Markdown pages are not dead', () => {
  const dead: string[] = []
  for (const page of pages()) {
    // Code blocks hold examples, not links.
    const text = readFileSync(join(root, page), 'utf8').replace(/```[\s\S]*?```/g, '')
    for (const match of text.matchAll(/!?\[[^\]]*\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g)) {
      const target = match[1].split('#')[0]
      if (target.includes(PICTURES_TO_COME)) continue
      if (!target || /^[a-z][a-z0-9+.-]*:/i.test(target)) continue
      if (!existsSync(resolve(root, dirname(page), decodeURIComponent(target)))) dead.push(`${page} → ${match[1]}`)
    }
  }
  assert.deepEqual(dead, [])
})
