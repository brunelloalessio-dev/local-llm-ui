// Not a test file: prints how much the model reads before the first word of a chat, with fake data.
// Does not turn the model on. `npm run peso-prompt`
import { promptWeight } from '../promptWeight'

const row = (item: { name: string; chars: number; tokens: number }) =>
  `${item.name.padEnd(24)} ${String(item.chars).padStart(7)} caratteri  ~${String(item.tokens).padStart(5)} token`

for (const [setup, title] of [
  ['project', 'Chat con il Web, in un progetto'],
  ['work', 'Chat senza Web, con un documento, codice e file']
] as const) {
  const { system, tools, total } = promptWeight(setup)
  console.log(`${title}\n${[system, ...tools].map(row).join('\n')}\n\n${row(total)}  (${tools.length} strumenti)\n`)
}
