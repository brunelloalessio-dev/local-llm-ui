// Runs the Python tests: the command is called python3 on the Mac and python on Windows.
import { spawnSync } from 'node:child_process'

const command = process.platform === 'win32' ? 'python' : 'python3'
// -B: no __pycache__ folders left in the repository.
const result = spawnSync(command, ['-B', '-m', 'unittest', 'discover', '-s', 'test', '-p', 'test_*.py'], {
  stdio: 'inherit'
})
if (result.error) console.error(`Non riesco ad avviare ${command}: ${result.error.message}`)
process.exit(result.status ?? 1)
