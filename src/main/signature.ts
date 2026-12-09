import { execFile } from 'child_process'
import { dirname } from 'path'
import { app } from 'electron'

/**
 * Tells from the output of `codesign -dv` whether an app has the ad-hoc signature, the one of the
 * public `.dmg`: macOS then forgets the Calendar permission at every new version.
 *
 * @param output - what `codesign -dv --verbose=2` printed (it writes to the error stream)
 * @returns true for `Signature=adhoc`
 * @example isAdHoc('Identifier=app.lume.desktop\nSignature=adhoc') // true
 */
export function isAdHoc(output: string): boolean {
  return /^Signature=adhoc$/m.test(output)
}

let cached: Promise<boolean> | null = null

/**
 * Whether the running Fioca.app has the ad-hoc signature. False when it is not a packaged Mac app
 * (development, Windows) or when `codesign` cannot say: the warning is then simply not shown.
 *
 * @returns true only when the signature is ad-hoc
 */
export function hasAdHocSignature(): Promise<boolean> {
  if (process.platform !== 'darwin' || !app.isPackaged) return Promise.resolve(false)
  // Fioca.app/Contents/MacOS/Fioca → Fioca.app
  const bundle = dirname(dirname(dirname(process.execPath)))
  cached ??= new Promise((resolve) => {
    execFile('/usr/bin/codesign', ['-dv', '--verbose=2', bundle], { timeout: 10_000 }, (_error, stdout, stderr) =>
      resolve(isAdHoc(`${stdout}\n${stderr}`))
    )
  })
  return cached
}
