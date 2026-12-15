// Starts a JavaScript card in its own thread and waits for it, with a last time limit of its own.
import { Worker } from 'node:worker_threads'
import workerPath from './javascriptWorker?modulePath'
import { CODE_TIMEOUT_MS } from '../shared/limits'
import type { CodeResult } from '../shared/codeRun'

/** Extra time for the thread to start and load the engine before it is thrown away regardless. */
const START_MARGIN_MS = 5000

let busy = false

/**
 * Runs a script in QuickJS, in a thread of its own: no network, no files, no programs, on every computer.
 *
 * ! The engine stops the script at `CODE_TIMEOUT_MS`; if the thread does not answer a little later, it is
 * ! ended from here, so a card never waits for ever.
 *
 * @param code - the script
 * @returns what came out, or `busy` while another script runs
 */
export async function runJavaScriptCard(code: string): Promise<CodeResult | 'busy'> {
  if (busy) return 'busy'
  busy = true
  const started = Date.now()
  try {
    return await new Promise<CodeResult>((resolve) => {
      const worker = new Worker(workerPath, { workerData: { code, timeoutMs: CODE_TIMEOUT_MS } })
      let done = false
      /** Ends the wait once, with what came out: the thread's exit comes after its answer. */
      const finish = (result: CodeResult) => {
        if (done) return
        done = true
        clearTimeout(timer)
        void worker.terminate()
        resolve(result)
      }
      /** A run that never answered: stopped, or broken before the script. */
      const stopped = (error: string, timedOut: boolean): CodeResult => ({
        output: '',
        error,
        exitCode: null,
        timedOut,
        ms: Date.now() - started
      })
      const timer = setTimeout(() => finish(stopped('', true)), CODE_TIMEOUT_MS + START_MARGIN_MS)
      worker.once('message', (message: { result?: CodeResult; failure?: string }) =>
        finish(message.result ?? stopped(message.failure ?? '', false))
      )
      worker.once('error', (error: Error) => finish(stopped(error.message, false)))
      worker.once('exit', () => finish(stopped('', false)))
    })
  } finally {
    busy = false
  }
}
