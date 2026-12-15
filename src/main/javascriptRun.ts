// Runs a piece of JavaScript the model proposed inside QuickJS, a JavaScript engine compiled to WebAssembly.
// ! The engine has no network, no files, no programs and no way out of its memory: only what is defined here
// ! (`console`) reaches the script. That holds the same on the Mac and on Windows, with no sandbox needed.
import { newQuickJSWASMModuleFromVariant, type QuickJSContext, type QuickJSHandle } from 'quickjs-emscripten-core'
import variant from '@jitl/quickjs-singlefile-cjs-release-sync'
import { cutOutput, type CodeResult } from '../shared/codeRun'

/** How much the script may print, per stream, before the rest is thrown away: well above what is kept. */
const PRINTED_MAX = 64_000
/** Memory of the engine: plenty for sums and lists, far from what would trouble the computer. */
const MEMORY_BYTES = 64 * 1024 * 1024
/** Depth of calls before a runaway recursion stops with an error instead of crashing. */
const STACK_BYTES = 1024 * 1024

/**
 * Writes a value the way `console.log` would: text as it is, everything else in a readable form.
 *
 * @param context - the engine's context
 * @param handle - the value inside the engine
 * @returns the text
 */
function printable(context: QuickJSContext, handle: QuickJSHandle): string {
  const kind = context.typeof(handle)
  if (kind === 'string') return context.getString(handle)
  if (kind === 'undefined' || kind === 'function' || kind === 'symbol' || kind === 'bigint')
    return String(context.dump(handle))
  const value: unknown = context.dump(handle)
  if (value instanceof Object && 'message' in value && 'name' in value) return `${value.name}: ${value.message}`
  try {
    return typeof value === 'object' ? JSON.stringify(value) : String(value)
  } catch {
    return String(value)
  }
}

/**
 * Gives the script `console.log`, `console.info`, `console.warn` and `console.error`.
 *
 * @param context - the engine's context
 * @param out - receives what goes to the output
 * @param err - receives what goes to the errors
 */
function addConsole(context: QuickJSContext, out: (line: string) => void, err: (line: string) => void): void {
  const console = context.newObject()
  for (const [name, write] of [
    ['log', out],
    ['info', out],
    ['warn', err],
    ['error', err]
  ] as const) {
    const fn = context.newFunction(name, (...args) => {
      write(args.map((arg) => printable(context, arg)).join(' '))
    })
    context.setProp(console, name, fn)
    fn.dispose()
  }
  context.setProp(context.global, 'console', console)
  console.dispose()
}

/**
 * Runs a script once, in a fresh engine, and says what it printed.
 *
 * @param code - the script
 * @param timeoutMs - when the engine stops it
 * @returns the output, the errors, 0 or 1 as exit code (null when stopped for the time) and how long it took
 * @example await runJavaScript('console.log(2 ** 10)', 5000) // { output: '1024', exitCode: 0, … }
 */
export async function runJavaScript(code: string, timeoutMs: number): Promise<CodeResult> {
  const started = Date.now()
  const engine = await newQuickJSWASMModuleFromVariant(variant)
  const runtime = engine.newRuntime()
  const deadline = started + timeoutMs
  runtime.setMemoryLimit(MEMORY_BYTES)
  runtime.setMaxStackSize(STACK_BYTES)
  // The engine asks this every so often: true stops the script, even inside an endless loop.
  let interrupted = false
  runtime.setInterruptHandler(() => (interrupted ||= Date.now() > deadline))
  const context = runtime.newContext()
  let out = ''
  let err = ''
  /** Adds a line to one of the two streams, up to its limit. */
  const append = (stream: string, line: string) => (stream.length < PRINTED_MAX ? `${stream}${line}\n` : stream)
  addConsole(
    context,
    (line) => (out = append(out, line)),
    (line) => (err = append(err, line))
  )
  let failed = false
  const result = context.evalCode(code, 'main.js')
  if (result.error) {
    failed = true
    err = append(err, printable(context, result.error))
    result.error.dispose()
  } else {
    result.value.dispose()
    // Promises the script started: `.then(console.log)` prints too.
    const jobs = runtime.executePendingJobs()
    if (jobs.error) {
      failed = true
      err = append(err, printable(context, jobs.error))
      jobs.error.dispose()
    }
  }
  context.dispose()
  runtime.dispose()
  // * Stopped by the engine, not merely finished a little late.
  const timedOut = interrupted
  return {
    output: cutOutput(out.trimEnd()),
    error: cutOutput(err.trimEnd()),
    exitCode: timedOut ? null : failed ? 1 : 0,
    timedOut,
    ms: Date.now() - started
  }
}
