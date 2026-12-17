// Not a test file: prints how much the model reads before the first word of a chat, with fake data.
// Does not turn the model on. `npm run peso-prompt`
import { promptWeight } from '../promptWeight'

const { system, tools, total } = promptWeight()
const row = (item: { name: string; chars: number; tokens: number }) =>
  `${item.name.padEnd(24)} ${String(item.chars).padStart(7)} caratteri  ~${String(item.tokens).padStart(5)} token`
console.log([system, ...tools].map(row).join('\n'))
console.log(`\n${row(total)}  (${tools.length} strumenti)`)
