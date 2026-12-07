// I test del Python: il comando si chiama python3 sul Mac e python su Windows.
import { spawnSync } from 'node:child_process'

const comando = process.platform === 'win32' ? 'python' : 'python3'
const esito = spawnSync(comando, ['-B', '-m', 'unittest', 'discover', '-s', 'test', '-p', 'test_*.py'], {
  stdio: 'inherit'
})
if (esito.error) console.error(`Non riesco ad avviare ${comando}: ${esito.error.message}`)
process.exit(esito.status ?? 1)
