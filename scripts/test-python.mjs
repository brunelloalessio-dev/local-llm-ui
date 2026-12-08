// Runs the Python tests: the command is called python3 on the Mac and python on Windows.
import { spawnSync } from 'node:child_process'

const comando = process.platform === 'win32' ? 'python' : 'python3'
// -B: no __pycache__ folders left in the repository.
const esito = spawnSync(comando, ['-B', '-m', 'unittest', 'discover', '-s', 'test', '-p', 'test_*.py'], {
  stdio: 'inherit'
})
if (esito.error) console.error(`Non riesco ad avviare ${comando}: ${esito.error.message}`)
process.exit(esito.status ?? 1)
