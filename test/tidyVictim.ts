// Not a test: the program `tidyMoves.test.ts` kills while it moves forty files.
import { unlink } from 'node:fs/promises'
import { mkdirSync, readdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { moveOne, planMove } from '../src/main/tidyMoves'

const [folder, disk] = process.argv.slice(2)
mkdirSync(join(folder, 'out'))
const names = readdirSync(join(folder, 'in')).sort((a, b) => parseInt(a) - parseInt(b))
const moves = names.map((name) => planMove(join(folder, 'in', name), join(folder, 'out', `nuovo-${name}`))!)
writeFileSync(join(folder, 'journal.json'), JSON.stringify({ at: 1, folders: [join(folder, 'out')], moves }))
process.send?.('go')
const noLinks = { unlink, link: () => Promise.reject(Object.assign(new Error('no'), { code: 'EXDEV' })) }
for (const move of moves) await moveOne(move, disk === 'copy' ? noLinks : undefined)
