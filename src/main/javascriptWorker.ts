// The thread a JavaScript card runs in, so that a long script never stops the window or the phones.
// It gets the code once, answers once with the result, and is thrown away.
import { parentPort, workerData } from 'node:worker_threads'
import { runJavaScript } from './javascriptRun'

const { code, timeoutMs } = workerData as { code: string; timeoutMs: number }
void runJavaScript(code, timeoutMs).then(
  (result) => parentPort?.postMessage({ result }),
  (error: unknown) => parentPort?.postMessage({ failure: String(error) })
)
