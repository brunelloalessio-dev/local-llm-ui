// How much memory the computer could give a model now. Read when the model server is asked how it is.
import { execFile } from 'child_process'
import { freemem, totalmem } from 'os'
import { isTestCopy } from './paths'

/**
 * The memory free for a new model, in bytes. On the Mac «free» memory is always low, because the
 * system keeps files in the rest: the share the system itself counts as available
 * (`kern.memorystatus_level`, the one behind the memory pressure) says it better. Elsewhere the
 * system's free memory is already that number.
 *
 * A test copy may be given the number with `LUME_MEMORIA_LIBERA`, so the warning of low memory can be
 * tried on any computer.
 *
 * @returns the bytes, or undefined when the Mac does not answer in time
 */
export function availableMemory(): Promise<number | undefined> {
  const given = Number(process.env.LUME_MEMORIA_LIBERA)
  if (isTestCopy() && given > 0) return Promise.resolve(given)
  if (process.platform !== 'darwin') return Promise.resolve(freemem())
  return new Promise((resolve) => {
    execFile('sysctl', ['-n', 'kern.memorystatus_level'], { timeout: 2000 }, (error, stdout) => {
      const percent = Number(String(stdout).trim())
      resolve(
        !error && Number.isFinite(percent) && percent > 0 && percent <= 100 ? (totalmem() * percent) / 100 : undefined
      )
    })
  })
}
